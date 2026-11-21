"""
FocusMate AI - Module 11 Billing & Entitlements Constants.
Pure domain constants, feature keys, entitlement matrices, and state transitions.
"""

# Stable feature keys for entitlement gating
FEATURE_KEYS = {
    'UNLIMITED_HISTORY': 'unlimited_history',
    'HIGHER_COACH_QUOTAS': 'higher_coach_quotas',
    'EXTRA_SHARE_CARD_THEMES': 'extra_share_card_themes',
    'HIGHER_CIRCLE_LIMITS': 'higher_circle_limits',
    'EXTENDED_WEEKLY_REPORT': 'extended_weekly_report',
    'COSMETIC_THEMES': 'cosmetic_themes',
}

# Non-negotiable never-paywalled core features
NEVER_PAYWALLED_FEATURES = [
    'live_detection',
    'calibration',
    'smart_alerts',
    'gentle_mode',
    'guest_mode',
    'offline_sync',
    'pomodoro',
    'gamification_basic',
    'dashboard_basic',
    'safety_controls',
    'privacy_controls',
    'data_export',
    'account_deletion',
    'coach_crisis',
]

# Baseline Entitlement Matrix per Tier
DEFAULT_ENTITLEMENT_MATRIX = {
    'free': {
        'unlimited_history': False,
        'dashboard_history_days': 90,
        'higher_coach_quotas': False,
        'coach_weekly_plan_quota': 2,
        'coach_debrief_quota': 5,
        'coach_ask_quota': 10,
        'extra_share_card_themes': False,
        'higher_circle_limits': False,
        'max_circle_memberships': 3,
        'extended_weekly_report': False,
        'cosmetic_themes': False,
    },
    'premium': {
        'unlimited_history': True,
        'dashboard_history_days': 3650,  # Effectively unlimited (10 years)
        'higher_coach_quotas': True,
        'coach_weekly_plan_quota': 10,
        'coach_debrief_quota': 25,
        'coach_ask_quota': 50,
        'extra_share_card_themes': True,
        'higher_circle_limits': True,
        'max_circle_memberships': 10,
        'extended_weekly_report': True,
        'cosmetic_themes': True,
    },
}

# Grant sources
GRANT_SOURCES = [
    ('purchase', 'Purchase'),
    ('voucher', 'Voucher'),
    ('referral', 'Referral'),
    ('trial', 'Trial'),
    ('admin_grant', 'Admin Grant'),
    ('org_seat', 'Org Seat'),  # Reserved for Module 12
]

# Payment Statuses
PAYMENT_STATUS_CREATED = 'created'
PAYMENT_STATUS_PENDING = 'pending'
PAYMENT_STATUS_PAID = 'paid'
PAYMENT_STATUS_FAILED = 'failed'
PAYMENT_STATUS_CANCELLED = 'cancelled'
PAYMENT_STATUS_EXPIRED = 'expired'
PAYMENT_STATUS_REFUNDED = 'refunded'
PAYMENT_STATUS_PARTIALLY_REFUNDED = 'partially_refunded'

PAYMENT_STATUS_CHOICES = [
    (PAYMENT_STATUS_CREATED, 'Created'),
    (PAYMENT_STATUS_PENDING, 'Pending'),
    (PAYMENT_STATUS_PAID, 'Paid'),
    (PAYMENT_STATUS_FAILED, 'Failed'),
    (PAYMENT_STATUS_CANCELLED, 'Cancelled'),
    (PAYMENT_STATUS_EXPIRED, 'Expired'),
    (PAYMENT_STATUS_REFUNDED, 'Refunded'),
    (PAYMENT_STATUS_PARTIALLY_REFUNDED, 'Partially Refunded'),
]

# Explicit Allowed Transitions Table
PAYMENT_ALLOWED_TRANSITIONS = {
    PAYMENT_STATUS_CREATED: {
        PAYMENT_STATUS_PENDING,
        PAYMENT_STATUS_CANCELLED,
        PAYMENT_STATUS_EXPIRED,
    },
    PAYMENT_STATUS_PENDING: {
        PAYMENT_STATUS_PAID,
        PAYMENT_STATUS_FAILED,
        PAYMENT_STATUS_CANCELLED,
        PAYMENT_STATUS_EXPIRED,
    },
    PAYMENT_STATUS_PAID: {
        PAYMENT_STATUS_REFUNDED,
        PAYMENT_STATUS_PARTIALLY_REFUNDED,
    },
    PAYMENT_STATUS_FAILED: {
        PAYMENT_STATUS_EXPIRED,
    },
    PAYMENT_STATUS_CANCELLED: set(),
    PAYMENT_STATUS_EXPIRED: set(),
    PAYMENT_STATUS_REFUNDED: set(),
    PAYMENT_STATUS_PARTIALLY_REFUNDED: {
        PAYMENT_STATUS_REFUNDED,
    },
}

# 12-char unambiguous alphabet: excludes 0, 1, I, O to avoid readability confusion
VOUCHER_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
VOUCHER_CODE_LENGTH = 12

# Minimum charge in minor units (e.g. 100 poisha = 1 BDT, 50 cents)
MINIMUM_CHARGE_MINOR = 100

# Error codes
ERROR_CODES = {
    'PREMIUM_REQUIRED': 'PREMIUM_REQUIRED',
    'PAYMENTS_DISABLED': 'PAYMENTS_DISABLED',
    'PREMIUM_DISABLED': 'PREMIUM_DISABLED',
    'COUPON_INVALID': 'COUPON_INVALID',
    'COUPON_EXPIRED': 'COUPON_EXPIRED',
    'COUPON_LIMIT_REACHED': 'COUPON_LIMIT_REACHED',
    'VOUCHER_INVALID': 'VOUCHER_INVALID',
    'VOUCHER_EXPIRED': 'VOUCHER_EXPIRED',
    'VOUCHER_ALREADY_REDEEMED': 'VOUCHER_ALREADY_REDEEMED',
    'TRIAL_ALREADY_USED': 'TRIAL_ALREADY_USED',
    'REFERRAL_INVALID': 'REFERRAL_INVALID',
    'SELF_REFERRAL_FORBIDDEN': 'SELF_REFERRAL_FORBIDDEN',
    'REFERRAL_LIMIT_REACHED': 'REFERRAL_LIMIT_REACHED',
    'EMAIL_VERIFICATION_REQUIRED': 'EMAIL_VERIFICATION_REQUIRED',
    'IDEMPOTENCY_CONFLICT': 'IDEMPOTENCY_CONFLICT',
    'PROVIDER_UNAVAILABLE': 'PROVIDER_UNAVAILABLE',
    'PAYMENT_NOT_FOUND': 'PAYMENT_NOT_FOUND',
    'ILLEGAL_TRANSITION': 'ILLEGAL_TRANSITION',
    'INVALID_PAYMENT_STATE': 'INVALID_PAYMENT_STATE',
}
