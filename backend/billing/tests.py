"""
FocusMate AI - Module 11 Billing & Entitlements Test Suite.
Comprehensive verification of pricing math, state machine, stacking grants,
idempotency, provider adapters, voucher throttling, trial once-only,
referral rewards, gift flows, cross-user isolation, and the 'Never Paywalled' invariant.
"""

import uuid
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from django.test import TestCase, override_settings
from django.contrib.auth import get_user_model
from django.utils import timezone
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework import status

from billing.models import (
    Plan,
    PlanConfig,
    EntitlementGrant,
    Payment,
    PaymentEvent,
    Receipt,
    Voucher,
    VoucherRedemption,
    Coupon,
    ReferralCode,
    Referral,
)
from billing.constants import (
    FEATURE_KEYS,
    NEVER_PAYWALLED_FEATURES,
    PAYMENT_STATUS_CREATED,
    PAYMENT_STATUS_PENDING,
    PAYMENT_STATUS_PAID,
    PAYMENT_STATUS_FAILED,
    PAYMENT_STATUS_CANCELLED,
    PAYMENT_STATUS_EXPIRED,
    MINIMUM_CHARGE_MINOR,
)
from billing.engine import (
    compute_entitlements,
    calculate_grant_window,
    price_quote,
    transition_payment_status,
    InvalidPaymentTransitionError,
)
from billing.services import (
    get_user_entitlements,
    finalize_payment,
    redeem_voucher,
    start_trial,
    claim_referral_code,
    check_and_reward_referral_session,
    ensure_referral_code,
)
from billing.permissions import RequiresFeature
from core.models import AppConfig

User = get_user_model()


class BillingEnginePureTests(TestCase):
    """1. Pricing arithmetic, coupon edge cases, state machine & stacking grant window."""

    def test_price_quote_without_coupon(self):
        quote = price_quote(29900, 'BDT', None)
        self.assertEqual(quote['original_price_minor'], 29900)
        self.assertEqual(quote['discount_minor'], 0)
        self.assertEqual(quote['final_price_minor'], 29900)

    def test_price_quote_percent_off_rounding_half_up(self):
        coupon = {'percent_off': 25}
        # 29900 * 25% = 7475.0 poisha
        quote = price_quote(29900, 'BDT', coupon)
        self.assertEqual(quote['discount_minor'], 7475)
        self.assertEqual(quote['final_price_minor'], 22425)

    def test_price_quote_amount_off_and_minimum_charge_floor(self):
        # Discount leaves 50 poisha -> floor bumps to MINIMUM_CHARGE_MINOR (100 poisha)
        coupon = {'amount_off_minor': 29850}
        quote = price_quote(29900, 'BDT', coupon)
        self.assertEqual(quote['final_price_minor'], MINIMUM_CHARGE_MINOR)
        self.assertEqual(quote['discount_minor'], 29900 - MINIMUM_CHARGE_MINOR)

    def test_price_quote_100_percent_off_free_pass(self):
        coupon = {'percent_off': 100}
        quote = price_quote(29900, 'BDT', coupon)
        self.assertEqual(quote['discount_minor'], 29900)
        self.assertEqual(quote['final_price_minor'], 0)

    def test_payment_state_machine_legal_transitions(self):
        self.assertEqual(transition_payment_status('created', 'pending'), 'pending')
        self.assertEqual(transition_payment_status('pending', 'paid'), 'paid')
        self.assertEqual(transition_payment_status('paid', 'refunded'), 'refunded')
        self.assertEqual(transition_payment_status('pending', 'cancelled'), 'cancelled')
        self.assertEqual(transition_payment_status('created', 'expired'), 'expired')

    def test_payment_state_machine_illegal_transitions_raise(self):
        with self.assertRaises(InvalidPaymentTransitionError):
            transition_payment_status('created', 'paid')  # cannot jump directly to paid without pending

        with self.assertRaises(InvalidPaymentTransitionError):
            transition_payment_status('paid', 'pending')

        with self.assertRaises(InvalidPaymentTransitionError):
            transition_payment_status('expired', 'paid')

    def test_calculate_grant_window_stacking(self):
        now = datetime(2026, 11, 21, 12, 0, 0, tzinfo=ZoneInfo('UTC'))
        # 1. No current grant
        start, end = calculate_grant_window(None, now, 30)
        self.assertEqual(start, now)
        self.assertEqual(end, now + timedelta(days=30))

        # 2. Existing grant expiring in 10 days -> stacks from existing end
        current_end = now + timedelta(days=10)
        start2, end2 = calculate_grant_window(current_end, now, 30)
        self.assertEqual(start2, now)
        self.assertEqual(end2, current_end + timedelta(days=30))

        # 3. Existing grant expired yesterday -> stacks from now
        expired_end = now - timedelta(days=1)
        start3, end3 = calculate_grant_window(expired_end, now, 30)
        self.assertEqual(start3, now)
        self.assertEqual(end3, now + timedelta(days=30))

    def test_compute_entitlements_tier_and_grace_period(self):
        now = datetime(2026, 11, 21, 12, 0, 0, tzinfo=ZoneInfo('UTC'))
        # Active grant
        grants = [{'source': 'purchase', 'ends_at': now + timedelta(days=15)}]
        ent = compute_entitlements(grants, now)
        self.assertEqual(ent['tier'], 'premium')
        self.assertIn('purchase', ent['sources'])
        self.assertFalse(ent['in_grace_period'])
        self.assertTrue(ent['features']['cosmetic_themes'])

        # Expired within 3-day grace
        grants_grace = [{'source': 'voucher', 'ends_at': now - timedelta(days=2)}]
        ent_grace = compute_entitlements(grants_grace, now, grace_days=3)
        self.assertEqual(ent_grace['tier'], 'free')  # Access drops to free!
        self.assertTrue(ent_grace['in_grace_period'])  # Grace badge shown in UI

        # Expired beyond grace
        grants_old = [{'source': 'voucher', 'ends_at': now - timedelta(days=10)}]
        ent_old = compute_entitlements(grants_old, now, grace_days=3)
        self.assertEqual(ent_old['tier'], 'free')
        self.assertFalse(ent_old['in_grace_period'])


class BillingServiceAndAPIIntegrationTests(TestCase):
    """Integration tests for payments, idempotency, vouchers, trials, referrals and isolation."""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            email='student@focusmate.ai',
            password='Password123!',
            email_verified_at=timezone.now(),
            age_confirmed_at=timezone.now()
        )
        self.other_user = User.objects.create_user(
            email='other@focusmate.ai',
            password='Password123!',
            email_verified_at=timezone.now(),
            age_confirmed_at=timezone.now()
        )
        self.plan = Plan.objects.create(
            code='monthly_pass',
            name_bn='মাসিক স্টাডি পাস',
            name_en='Monthly Study Pass',
            period_days=30,
            price_minor=29900,
            currency='BDT',
            active=True
        )
        AppConfig.get_solo()

    def test_never_paywalled_invariant_protection(self):
        """Rule 1: Enforce that protected core features CANNOT be gated."""
        for protected in NEVER_PAYWALLED_FEATURES:
            with self.assertRaises(AssertionError):
                RequiresFeature(protected)

    def test_checkout_creates_payment_with_mock_provider(self):
        self.client.force_authenticate(user=self.user)
        res = self.client.post(reverse('billing-checkout'), {
            'plan_code': 'monthly_pass',
            'provider': 'mock',
            'idempotency_key': f"idem_{uuid.uuid4()}",
        })
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertIn('payment_id', res.data)
        self.assertIn('redirect_url', res.data)
        payment = Payment.objects.get(id=res.data['payment_id'])
        self.assertEqual(payment.status, PAYMENT_STATUS_PENDING)
        self.assertEqual(payment.amount_minor, 29900)

    def test_unverified_email_blocked_from_checkout(self):
        unverified_user = User.objects.create_user(
            email='unverified@focusmate.ai',
            password='Password123!'
        )
        self.client.force_authenticate(user=unverified_user)
        res = self.client.post(reverse('billing-checkout'), {
            'plan_code': 'monthly_pass',
            'provider': 'mock',
            'idempotency_key': f"idem_{uuid.uuid4()}",
        })
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(res.data['error']['code'], 'EMAIL_VERIFICATION_REQUIRED')

    def test_finalize_payment_idempotency_and_grant_creation(self):
        payment = Payment.objects.create(
            user=self.user,
            plan=self.plan,
            provider='mock',
            idempotency_key=f"idem_{uuid.uuid4()}",
            amount_minor=29900,
            currency='BDT',
            status=PAYMENT_STATUS_PENDING
        )

        # 1. First finalize call
        p1 = finalize_payment(payment.id, provider_event_id='evt_1', provider_ref='REF123')
        self.assertEqual(p1.status, PAYMENT_STATUS_PAID)
        self.assertTrue(hasattr(p1, 'receipt'))
        grant_count_1 = EntitlementGrant.objects.filter(user=self.user, payment=p1).count()
        self.assertEqual(grant_count_1, 1)

        # Entitlement check
        entitlements = get_user_entitlements(self.user)
        self.assertEqual(entitlements['tier'], 'premium')
        self.assertTrue(entitlements['features']['unlimited_history'])

        # 2. Duplicate finalize call -> Idempotent no-op!
        p2 = finalize_payment(payment.id, provider_event_id='evt_duplicate')
        self.assertEqual(p2.status, PAYMENT_STATUS_PAID)
        grant_count_2 = EntitlementGrant.objects.filter(user=self.user, payment=p2).count()
        self.assertEqual(grant_count_2, 1)  # No duplicate grant!

    def test_finalize_payment_mismatched_amount_rejected(self):
        payment = Payment.objects.create(
            user=self.user,
            plan=self.plan,
            provider='mock',
            idempotency_key=f"idem_{uuid.uuid4()}",
            amount_minor=29900,
            currency='BDT',
            status=PAYMENT_STATUS_PENDING
        )
        # Provider reports tampered amount 100 poisha instead of 29900
        p = finalize_payment(payment.id, validated_amount_minor=100)
        self.assertEqual(p.status, PAYMENT_STATUS_FAILED)
        self.assertEqual(p.failure_code, 'AMOUNT_MISMATCH')
        self.assertEqual(EntitlementGrant.objects.filter(payment=p).count(), 0)

    def test_gift_checkout_and_redemption_flow(self):
        """User A buys gift pass; Voucher code generated; User B redeems it."""
        payment = Payment.objects.create(
            user=self.user,
            plan=self.plan,
            provider='mock',
            idempotency_key=f"idem_{uuid.uuid4()}",
            amount_minor=29900,
            currency='BDT',
            status=PAYMENT_STATUS_PENDING,
            is_gift=True
        )
        p = finalize_payment(payment.id, provider_event_id='evt_gift')
        self.assertEqual(p.status, PAYMENT_STATUS_PAID)

        # User A does NOT get the grant because it is a gift
        self.assertEqual(EntitlementGrant.objects.filter(user=self.user, payment=p).count(), 0)

        # Voucher was created
        voucher = Voucher.objects.get(created_by=self.user)
        self.assertEqual(voucher.redeemed_count, 0)
        self.assertEqual(voucher.max_redemptions, 1)

        # User B redeems the voucher
        grant = redeem_voucher(self.other_user, voucher.code)
        self.assertEqual(grant.user, self.other_user)
        voucher.refresh_from_db()
        self.assertEqual(voucher.redeemed_count, 1)

        # Second redemption by anyone is rejected
        with self.assertRaises(ValueError):
            redeem_voucher(self.other_user, voucher.code)

    def test_trial_start_once_per_account(self):
        self.client.force_authenticate(user=self.user)
        res = self.client.post(reverse('billing-trial-start'))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertTrue(res.data['success'])

        # Second trial request rejected
        res2 = self.client.post(reverse('billing-trial-start'))
        self.assertEqual(res2.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(res2.data['error']['code'], 'TRIAL_ALREADY_USED')

    def test_referral_registration_and_reward_on_qualifying_session(self):
        ref_code_obj = ensure_referral_code(self.user)

        # Referee claims code
        self.client.force_authenticate(user=self.other_user)
        res = self.client.post(reverse('billing-referral-claim'), {'code': ref_code_obj.code})
        self.assertEqual(res.status_code, status.HTTP_200_OK)

        referral = Referral.objects.get(referrer=self.user, referee=self.other_user)
        self.assertEqual(referral.status, 'pending')

        # 5 minute session: not enough to qualify (< 15 min)
        rewarded_short = check_and_reward_referral_session(self.other_user, 5 * 60)
        self.assertFalse(rewarded_short)

        # 25 minute focused session: qualifies!
        rewarded = check_and_reward_referral_session(self.other_user, 25 * 60)
        self.assertTrue(rewarded)

        referral.refresh_from_db()
        self.assertEqual(referral.status, 'rewarded')
        # Referrer received reward grant
        self.assertTrue(EntitlementGrant.objects.filter(user=self.user, source='referral').exists())

    def test_cross_user_payment_and_receipt_isolation(self):
        """User B cannot view User A's payments or receipts."""
        payment = Payment.objects.create(
            user=self.user,
            plan=self.plan,
            provider='mock',
            idempotency_key=f"idem_{uuid.uuid4()}",
            amount_minor=29900,
            status=PAYMENT_STATUS_PENDING
        )
        finalize_payment(payment.id)

        # User B tries to view User A's payment status
        self.client.force_authenticate(user=self.other_user)
        res_pay = self.client.get(reverse('billing-payment-status', kwargs={'pk': payment.id}))
        self.assertEqual(res_pay.status_code, status.HTTP_404_NOT_FOUND)

        # User B tries to view User A's receipt
        res_rec = self.client.get(reverse('billing-receipt-detail', kwargs={'payment_id': payment.id}))
        self.assertEqual(res_rec.status_code, status.HTTP_404_NOT_FOUND)

        # User A can view own payment and receipt
        self.client.force_authenticate(user=self.user)
        res_own_pay = self.client.get(reverse('billing-payment-status', kwargs={'pk': payment.id}))
        self.assertEqual(res_own_pay.status_code, status.HTTP_200_OK)
        res_own_rec = self.client.get(reverse('billing-receipt-detail', kwargs={'payment_id': payment.id}))
        self.assertEqual(res_own_rec.status_code, status.HTTP_200_OK)

    def test_voucher_rate_limiting_throttle(self):
        """Strict throttle on voucher redemption (5/hour)."""
        self.client.force_authenticate(user=self.user)
        for i in range(5):
            self.client.post(reverse('billing-voucher-redeem'), {'code': 'INVALID12345'})
        # 6th request is throttled
        res_throttled = self.client.post(reverse('billing-voucher-redeem'), {'code': 'INVALID12345'})
        self.assertEqual(res_throttled.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
