"""
FocusMate AI - Module 11 Billing Pure Core Engine.
Pure functions (no DB access, 100% deterministic, fully unit-tested):
- compute_entitlements
- calculate_grant_window
- price_quote
- state machine transition
- voucher, coupon, and referral eligibility rules
"""

import math
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional, Tuple
from .constants import (
    DEFAULT_ENTITLEMENT_MATRIX,
    PAYMENT_ALLOWED_TRANSITIONS,
    PAYMENT_STATUS_PAID,
    MINIMUM_CHARGE_MINOR,
)


class InvalidPaymentTransitionError(Exception):
    """Raised when an illegal payment state transition is attempted."""
    pass


def calculate_grant_window(
    current_ends_at: Optional[datetime],
    now: datetime,
    period_days: int
) -> Tuple[datetime, datetime]:
    """
    Computes stacking grant window.
    Overlapping grants stack by extending from max(now, current_ends_at) when granted.
    """
    starts_at = now
    base = max(now, current_ends_at) if current_ends_at else now
    ends_at = base + timedelta(days=period_days)
    return starts_at, ends_at


def compute_entitlements(
    grants: List[Any],
    now: datetime,
    plan_config: Optional[Dict[str, Any]] = None,
    grace_days: int = 3
) -> Dict[str, Any]:
    """
    Pure evaluator that computes user entitlement state from a list of grants.
    Overlapping grants stack; grace period only affects display metadata, never access.
    """
    matrix = plan_config if plan_config else DEFAULT_ENTITLEMENT_MATRIX

    # Normalize grants into objects with ends_at and source
    active_grants = []
    max_past_ends_at: Optional[datetime] = None

    for g in grants:
        ends_at = g.get('ends_at') if isinstance(g, dict) else getattr(g, 'ends_at', None)
        source = g.get('source') if isinstance(g, dict) else getattr(g, 'source', 'purchase')
        if not ends_at:
            continue

        if ends_at > now:
            active_grants.append((ends_at, source))
        else:
            if max_past_ends_at is None or ends_at > max_past_ends_at:
                max_past_ends_at = ends_at

    if active_grants:
        tier = 'premium'
        premium_until = max(item[0] for item in active_grants)
        sources = sorted(list({item[1] for item in active_grants}))
        in_grace = False
    else:
        tier = 'free'
        premium_until = None
        sources = []
        # Check grace window: expired within grace_days
        if max_past_ends_at and (now - max_past_ends_at) <= timedelta(days=grace_days):
            in_grace = True
        else:
            in_grace = False

    tier_features = matrix.get(tier, matrix.get('free', {}))

    return {
        'tier': tier,
        'features': tier_features,
        'premium_until': premium_until.isoformat() if premium_until else None,
        'sources': sources,
        'in_grace_period': in_grace,
    }


def price_quote(
    plan_price_minor: int,
    currency: str,
    coupon: Optional[Dict[str, Any]] = None,
    now: Optional[datetime] = None
) -> Dict[str, Any]:
    """
    Calculates exact integer price quotation for a plan and optional coupon.
    Integer arithmetic only; rounding rule: round half up; minimum charge rule.
    """
    if plan_price_minor < 0:
        raise ValueError("Plan price cannot be negative.")

    original_price = plan_price_minor
    discount = 0

    if coupon:
        if now:
            valid_from = coupon.get('valid_from')
            valid_to = coupon.get('valid_to')
            if valid_from and now < valid_from:
                raise ValueError("Coupon is not yet active.")
            if valid_to and now > valid_to:
                raise ValueError("Coupon has expired.")

        percent_off = coupon.get('percent_off')
        amount_off = coupon.get('amount_off_minor')

        if percent_off is not None:
            # Round half up integer arithmetic
            discount = int(math.floor((original_price * percent_off + 50) / 100))
        elif amount_off is not None:
            discount = amount_off

    discount = min(discount, original_price)
    discount = max(0, discount)

    final_price = original_price - discount

    # Minimum charge rule: if discount is not 100%, final charge cannot be less than MINIMUM_CHARGE_MINOR
    if discount > 0 and final_price > 0 and final_price < MINIMUM_CHARGE_MINOR:
        if original_price >= MINIMUM_CHARGE_MINOR:
            final_price = MINIMUM_CHARGE_MINOR
            discount = original_price - final_price

    return {
        'original_price_minor': original_price,
        'discount_minor': discount,
        'final_price_minor': final_price,
        'currency': currency,
        'coupon_code': coupon.get('code') if coupon else None,
    }


def transition_payment_status(current_status: str, target_status: str) -> str:
    """
    Payment status state machine.
    Enforces strict transitions from PAYMENT_ALLOWED_TRANSITIONS.
    """
    if current_status == target_status:
        return current_status

    allowed = PAYMENT_ALLOWED_TRANSITIONS.get(current_status, set())
    if target_status not in allowed:
        raise InvalidPaymentTransitionError(
            f"Illegal payment transition from '{current_status}' to '{target_status}'."
        )
    return target_status


def is_voucher_eligible(
    voucher_data: Dict[str, Any],
    now: datetime,
    user_already_redeemed: bool
) -> Tuple[bool, str]:
    """
    Pure validation of voucher redemption eligibility.
    """
    if user_already_redeemed:
        return False, "ALREADY_REDEEMED"

    expires_at = voucher_data.get('expires_at')
    if expires_at and now > expires_at:
        return False, "EXPIRED"

    redeemed_count = voucher_data.get('redeemed_count', 0)
    max_redemptions = voucher_data.get('max_redemptions', 1)
    if redeemed_count >= max_redemptions:
        return False, "MAX_REDEMPTIONS_REACHED"

    return True, ""


def is_coupon_eligible(
    coupon_data: Dict[str, Any],
    plan_code: str,
    now: datetime,
    user_use_count: int
) -> Tuple[bool, str]:
    """
    Pure validation of coupon eligibility.
    """
    valid_from = coupon_data.get('valid_from')
    if valid_from and now < valid_from:
        return False, "NOT_YET_VALID"

    valid_to = coupon_data.get('valid_to')
    if valid_to and now > valid_to:
        return False, "EXPIRED"

    applicable_plans = coupon_data.get('applicable_plans', [])
    if applicable_plans and plan_code not in applicable_plans:
        return False, "PLAN_NOT_APPLICABLE"

    per_user_limit = coupon_data.get('per_user_limit', 1)
    if user_use_count >= per_user_limit:
        return False, "PER_USER_LIMIT_REACHED"

    max_uses = coupon_data.get('max_uses')
    current_uses = coupon_data.get('current_uses', 0)
    if max_uses is not None and current_uses >= max_uses:
        return False, "MAX_USES_REACHED"

    return True, ""


def is_referral_eligible(
    referrer_id: int,
    referee_id: int,
    referrer_reward_count: int,
    max_rewards: int = 10
) -> Tuple[bool, str]:
    """
    Pure validation for referral registration and reward qualification.
    """
    if referrer_id == referee_id:
        return False, "SELF_REFERRAL_FORBIDDEN"

    if referrer_reward_count >= max_rewards:
        return False, "REFERRAL_CAP_REACHED"

    return True, ""
