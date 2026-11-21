"""
FocusMate AI - Module 11 Billing Services.
Transactional orchestration for payments, entitlements, vouchers, trials, and referrals.
"""

import secrets
import string
import logging
from datetime import timedelta
from typing import Any, Dict, Optional, Tuple
from django.db import transaction
from django.utils import timezone
from django.core.cache import cache
from django.conf import settings

from .models import (
    Plan,
    PlanConfig,
    EntitlementGrant,
    Payment,
    PaymentEvent,
    Receipt,
    ReceiptCounter,
    Voucher,
    VoucherRedemption,
    Coupon,
    CouponUse,
    ReferralCode,
    Referral,
)
from .constants import (
    PAYMENT_STATUS_PAID,
    PAYMENT_STATUS_PENDING,
    PAYMENT_STATUS_FAILED,
    PAYMENT_STATUS_CANCELLED,
    PAYMENT_STATUS_EXPIRED,
    VOUCHER_ALPHABET,
    VOUCHER_CODE_LENGTH,
    ERROR_CODES,
)
from .engine import (
    compute_entitlements,
    calculate_grant_window,
    transition_payment_status,
    is_voucher_eligible,
    is_coupon_eligible,
    is_referral_eligible,
    InvalidPaymentTransitionError,
)
from core.models import AppConfig

logger = logging.getLogger(__name__)

ENTITLEMENTS_CACHE_TTL = 60  # seconds


def get_user_entitlements(user: Any) -> Dict[str, Any]:
    """
    Returns user entitlements cached for 60 seconds with source attribution and feature matrix.
    """
    if not user or not user.is_authenticated:
        matrix = PlanConfig.get_solo().matrix
        return compute_entitlements([], timezone.now(), matrix)

    cache_key = f"billing:entitlements:{user.id}"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    now = timezone.now()
    grants = list(
        EntitlementGrant.objects.filter(
            user=user,
            ends_at__gte=now - timedelta(days=7)
        ).order_by('ends_at')
    )
    matrix = PlanConfig.get_solo().matrix
    entitlements = compute_entitlements(grants, now, matrix)

    cache.set(cache_key, entitlements, timeout=ENTITLEMENTS_CACHE_TTL)
    return entitlements


def invalidate_entitlements_cache(user_id: int) -> None:
    """Invalidates cached entitlements on state change."""
    cache.delete(f"billing:entitlements:{user_id}")


def generate_voucher_code() -> str:
    """Generates a secure 12-character unambiguous code: e.g. 4H7K-9P2X-8M5W."""
    raw = ''.join(secrets.choice(VOUCHER_ALPHABET) for _ in range(VOUCHER_CODE_LENGTH))
    return f"{raw[:4]}-{raw[4:8]}-{raw[8:12]}"


def finalize_payment(
    payment_id: Any,
    provider_event_id: str = '',
    provider_ref: str = '',
    validated_amount_minor: Optional[int] = None,
    validated_currency: Optional[str] = None,
    redacted_summary: Optional[Dict[str, Any]] = None,
) -> Payment:
    """
    Idempotent payment finalization inside select_for_update transaction.
    Grants entitlements, generates printable receipt, and handles gift flow.
    """
    with transaction.atomic():
        payment = Payment.objects.select_for_update().get(id=payment_id)

        # Idempotent return if already processed
        if payment.status == PAYMENT_STATUS_PAID:
            return payment

        now = timezone.now()

        # Validate amount and currency match our database record
        if validated_amount_minor is not None and validated_amount_minor != payment.amount_minor:
            logger.error(
                f"[Billing Anomaly] Amount mismatch on payment {payment.id}: "
                f"expected {payment.amount_minor}, got {validated_amount_minor}"
            )
            payment.status = PAYMENT_STATUS_FAILED
            payment.failure_code = 'AMOUNT_MISMATCH'
            payment.save(update_fields=['status', 'failure_code', 'updated_at'])
            return payment

        if validated_currency and validated_currency.upper() != payment.currency.upper():
            logger.error(
                f"[Billing Anomaly] Currency mismatch on payment {payment.id}: "
                f"expected {payment.currency}, got {validated_currency}"
            )
            payment.status = PAYMENT_STATUS_FAILED
            payment.failure_code = 'CURRENCY_MISMATCH'
            payment.save(update_fields=['status', 'failure_code', 'updated_at'])
            return payment

        # Transition status to PAID
        old_status = payment.status
        new_status = transition_payment_status(old_status, PAYMENT_STATUS_PAID)
        payment.status = new_status
        payment.paid_at = now
        if provider_ref:
            payment.provider_ref = provider_ref
        payment.save(update_fields=['status', 'paid_at', 'provider_ref', 'updated_at'])

        # Record idempotent PaymentEvent
        evt_id = provider_event_id or f"evt_finalize_{payment.id.hex[:12]}_{now.timestamp()}"
        PaymentEvent.objects.get_or_create(
            payment=payment,
            provider_event_id=evt_id,
            defaults={
                'kind': 'payment_success',
                'status_from': old_status,
                'status_to': new_status,
                'payload_hash': '',
                'redacted_summary': redacted_summary or {},
            }
        )

        # Grant or Gift Voucher
        if payment.is_gift:
            # Generate gift voucher code
            code = generate_voucher_code()
            voucher = Voucher.objects.create(
                code=code,
                plan=payment.plan,
                quantity=1,
                max_redemptions=1,
                expires_at=now + timedelta(days=365),
                created_by=payment.user,
                source='gift_purchase',
                note=f"Gift purchase for payment {payment.id}",
            )
        else:
            # Grant entitlement to the paying user
            last_grant = EntitlementGrant.objects.filter(
                user=payment.user,
                ends_at__gt=now
            ).order_by('-ends_at').first()

            starts_at, ends_at = calculate_grant_window(
                last_grant.ends_at if last_grant else None,
                now,
                payment.plan.period_days
            )
            EntitlementGrant.objects.create(
                user=payment.user,
                source='purchase',
                plan_code=payment.plan.code,
                starts_at=starts_at,
                ends_at=ends_at,
                payment=payment,
                note=f"Purchased plan {payment.plan.name_en}"
            )

        # Generate gapless sequential Receipt per calendar year
        year = now.year
        counter, _ = ReceiptCounter.objects.select_for_update().get_or_create(year=year)
        counter.last_number += 1
        counter.save(update_fields=['last_number'])

        receipt_number = f"RCP-{year}-{counter.last_number:06d}"
        seller_snapshot = getattr(settings, 'BILLING_SELLER_INFO', {})

        buyer_name = getattr(getattr(payment.user, 'profile', None), 'display_name', '') or payment.user.email

        line_items = [
            {
                'description': f"{payment.plan.name_en} ({payment.plan.period_days} Days)",
                'description_bn': f"{payment.plan.name_bn} ({payment.plan.period_days} দিন)",
                'quantity': 1,
                'unit_price_minor': payment.plan.price_minor,
                'discount_minor': payment.discount_minor,
                'total_minor': payment.amount_minor,
            }
        ]

        tax_fields = {
            'vat_applicable': False,
            'vat_rate': 0.0,
            'vat_amount_minor': 0,
            'note': '[PLACEHOLDER: VAT exemption under Bangladesh Digital Education Services Clause]',
        }

        Receipt.objects.get_or_create(
            payment=payment,
            defaults={
                'number': receipt_number,
                'seller_snapshot': seller_snapshot,
                'line_items': line_items,
                'tax_fields': tax_fields,
                'buyer_display_name': buyer_name,
            }
        )

        # Invalidate entitlements cache
        invalidate_entitlements_cache(payment.user.id)

        # Sync profile plan
        if hasattr(payment.user, 'profile'):
            payment.user.profile.plan = 'premium'
            payment.user.profile.save(update_fields=['plan'])

        return payment


def redeem_voucher(user: Any, code: str) -> EntitlementGrant:
    """
    Redeems a prepaid voucher code for the requesting user.
    Strictly throttled and audited.
    """
    normalized_code = code.strip().replace(' ', '').replace('-', '').upper()
    now = timezone.now()

    with transaction.atomic():
        # Lookup voucher with row lock
        vouchers = Voucher.objects.select_for_update().filter(
            models_code_normalized=normalized_code
        ) if hasattr(Voucher, 'models_code_normalized') else None

        # Standard filter with normalized matching
        voucher = None
        for v in Voucher.objects.select_for_update().all():
            if v.code.replace('-', '').upper() == normalized_code:
                voucher = v
                break

        if not voucher:
            raise ValueError("VOUCHER_INVALID")

        user_already_redeemed = VoucherRedemption.objects.filter(voucher=voucher, user=user).exists()
        eligible, reason = is_voucher_eligible(
            {
                'expires_at': voucher.expires_at,
                'redeemed_count': voucher.redeemed_count,
                'max_redemptions': voucher.max_redemptions,
            },
            now,
            user_already_redeemed
        )
        if not eligible:
            raise ValueError(f"VOUCHER_{reason}")

        # Compute stacking window
        last_grant = EntitlementGrant.objects.filter(
            user=user,
            ends_at__gt=now
        ).order_by('-ends_at').first()

        period_days = voucher.plan.period_days * voucher.quantity
        starts_at, ends_at = calculate_grant_window(
            last_grant.ends_at if last_grant else None,
            now,
            period_days
        )

        grant = EntitlementGrant.objects.create(
            user=user,
            source='voucher',
            plan_code=voucher.plan.code,
            starts_at=starts_at,
            ends_at=ends_at,
            voucher=voucher,
            note=f"Redeemed voucher {voucher.code}"
        )

        VoucherRedemption.objects.create(
            voucher=voucher,
            user=user,
            grant=grant
        )

        voucher.redeemed_count += 1
        voucher.save(update_fields=['redeemed_count'])

        invalidate_entitlements_cache(user.id)

        if hasattr(user, 'profile'):
            user.profile.plan = 'premium'
            user.profile.save(update_fields=['plan'])

        return grant


def start_trial(user: Any) -> EntitlementGrant:
    """
    Activates free trial once per verified account.
    """
    if not user.is_email_verified:
        raise ValueError("EMAIL_VERIFICATION_REQUIRED")

    # Check if user has already consumed trial
    if EntitlementGrant.objects.filter(user=user, source='trial').exists():
        raise ValueError("TRIAL_ALREADY_USED")

    app_cfg = AppConfig.get_solo()
    trial_days = app_cfg.trial_days or 14
    now = timezone.now()

    last_grant = EntitlementGrant.objects.filter(
        user=user,
        ends_at__gt=now
    ).order_by('-ends_at').first()

    starts_at, ends_at = calculate_grant_window(
        last_grant.ends_at if last_grant else None,
        now,
        trial_days
    )

    grant = EntitlementGrant.objects.create(
        user=user,
        source='trial',
        plan_code='trial',
        starts_at=starts_at,
        ends_at=ends_at,
        note=f"{trial_days}-day complimentary study trial"
    )

    invalidate_entitlements_cache(user.id)

    if hasattr(user, 'profile'):
        user.profile.plan = 'premium'
        user.profile.save(update_fields=['plan'])

    return grant


def claim_referral_code(referee: Any, code: str) -> Referral:
    """
    Associates referee with referrer's referral code during onboarding.
    """
    code_clean = code.strip().upper()
    try:
        ref_code_obj = ReferralCode.objects.select_related('user').get(code=code_clean)
    except ReferralCode.DoesNotExist:
        raise ValueError("REFERRAL_INVALID")

    referrer = ref_code_obj.user

    eligible, reason = is_referral_eligible(
        referrer.id,
        referee.id,
        Referral.objects.filter(referrer=referrer, status='rewarded').count()
    )
    if not eligible:
        raise ValueError(reason)

    if Referral.objects.filter(referee=referee).exists():
        raise ValueError("REFERRAL_ALREADY_CLAIMED")

    referral = Referral.objects.create(
        referrer=referrer,
        referee=referee,
        status='pending'
    )
    return referral


def check_and_reward_referral_session(user: Any, session_focused_seconds: int) -> bool:
    """
    Called after session completion. If referee completes >= 15 min focused study,
    rewards referrer with entitlement grant.
    """
    if session_focused_seconds < 15 * 60:
        return False

    try:
        referral = Referral.objects.select_related('referrer', 'referee').get(
            referee=user,
            status='pending'
        )
    except Referral.DoesNotExist:
        return False

    with transaction.atomic():
        app_cfg = AppConfig.get_solo()
        reward_days = app_cfg.referral_reward_days or 7
        now = timezone.now()

        # Check cap on referrer
        rewarded_count = Referral.objects.filter(
            referrer=referral.referrer,
            status='rewarded'
        ).count()

        if rewarded_count >= 10:
            referral.status = 'rejected'
            referral.save(update_fields=['status'])
            return False

        referral.status = 'rewarded'
        referral.rewarded_at = now
        referral.save(update_fields=['status', 'rewarded_at'])

        # Grant reward days to referrer
        last_grant = EntitlementGrant.objects.filter(
            user=referral.referrer,
            ends_at__gt=now
        ).order_by('-ends_at').first()

        starts_at, ends_at = calculate_grant_window(
            last_grant.ends_at if last_grant else None,
            now,
            reward_days
        )

        EntitlementGrant.objects.create(
            user=referral.referrer,
            source='referral',
            plan_code='referral_reward',
            starts_at=starts_at,
            ends_at=ends_at,
            note=f"Referral reward for {user.email}"
        )

        invalidate_entitlements_cache(referral.referrer.id)
        if hasattr(referral.referrer, 'profile'):
            referral.referrer.profile.plan = 'premium'
            referral.referrer.profile.save(update_fields=['plan'])

        return True


def ensure_referral_code(user: Any) -> ReferralCode:
    """Ensures a user has an unambiguous referral code."""
    code_obj, created = ReferralCode.objects.get_or_create(
        user=user,
        defaults={
            'code': f"FM{secrets.token_hex(4).upper()}"
        }
    )
    return code_obj
