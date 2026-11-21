import uuid
from django.db import models
from django.conf import settings
from django.core.exceptions import ValidationError
from django.utils import timezone
from .constants import (
    GRANT_SOURCES,
    PAYMENT_STATUS_CHOICES,
    PAYMENT_STATUS_CREATED,
    DEFAULT_ENTITLEMENT_MATRIX,
)


class Plan(models.Model):
    """
    Available study pass or subscription plans.
    Seeded placeholders are explicitly labeled as EXAMPLE in admin.
    """
    KIND_CHOICES = [
        ('pass', 'Prepaid Pass'),
        ('subscription', 'Auto-renewing Subscription'),
        ('seat_pack', 'Organization Seat Pack'),
    ]

    code = models.SlugField(max_length=50, unique=True, db_index=True)
    name_bn = models.CharField(max_length=100)
    name_en = models.CharField(max_length=100)
    description_bn = models.TextField(blank=True, default='')
    description_en = models.TextField(blank=True, default='')
    period_days = models.PositiveIntegerField(default=30)
    price_minor = models.PositiveIntegerField(help_text="Price in poisha or cents (e.g. 29900 = BDT 299.00)")
    currency = models.CharField(max_length=3, default='BDT', choices=[('BDT', 'BDT'), ('USD', 'USD')])
    active = models.BooleanField(default=True, db_index=True)
    sort_order = models.PositiveIntegerField(default=0)
    kind = models.CharField(max_length=20, choices=KIND_CHOICES, default='pass')
    provider_price_ref = models.CharField(max_length=120, null=True, blank=True, help_text="External price id for Stripe")

    class Meta:
        ordering = ['sort_order', 'price_minor']

    def __str__(self):
        return f"{self.name_en} ({self.code}) - {self.currency} {self.price_minor / 100:.2f}"

    @property
    def price_major(self):
        return self.price_minor / 100.0


class PlanConfig(models.Model):
    """
    Singleton configuration storing the entitlement matrix for Free and Premium tiers.
    Editable in Django Admin with validated JSON format.
    """
    matrix = models.JSONField(default=dict, blank=True, help_text="Tier to feature mapping JSON")
    updated_at = models.DateTimeField(auto_now=True)

    @classmethod
    def get_solo(cls):
        obj, created = cls.objects.get_or_create(id=1)
        if created or not obj.matrix:
            obj.matrix = DEFAULT_ENTITLEMENT_MATRIX
            obj.save(update_fields=['matrix'])
        return obj

    def save(self, *args, **kwargs):
        self.id = 1
        if not self.matrix:
            self.matrix = DEFAULT_ENTITLEMENT_MATRIX
        super().save(*args, **kwargs)

    def __str__(self):
        return "Billing PlanConfig Matrix (Singleton)"


class EntitlementGrant(models.Model):
    """
    Record of a user's entitlement window. Multiple grants stack by extending duration.
    """
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='entitlement_grants',
        db_index=True
    )
    source = models.CharField(max_length=30, choices=GRANT_SOURCES)
    plan_code = models.CharField(max_length=50, null=True, blank=True)
    starts_at = models.DateTimeField(default=timezone.now)
    ends_at = models.DateTimeField(db_index=True)
    payment = models.ForeignKey(
        'Payment',
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='grants'
    )
    voucher = models.ForeignKey(
        'Voucher',
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='grants'
    )
    note = models.CharField(max_length=255, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-ends_at']
        indexes = [
            models.Index(fields=['user', 'ends_at'], name='billing_grant_user_ends_idx'),
        ]

    def __str__(self):
        return f"{self.user.email}: {self.source} ({self.starts_at.date()} to {self.ends_at.date()})"

    @property
    def is_active(self):
        return self.ends_at > timezone.now()


class Payment(models.Model):
    """
    Record of a payment attempt. Strictly audited with state machine transitions.
    NEVER stores card, account, CVV, or phone numbers.
    """
    PROVIDER_CHOICES = [
        ('sslcommerz', 'SSLCommerz'),
        ('bkash', 'bKash'),
        ('stripe', 'Stripe'),
        ('mock', 'Mock Sandbox'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='payments'
    )
    plan = models.ForeignKey(Plan, on_delete=models.PROTECT, related_name='payments')
    provider = models.CharField(max_length=30, choices=PROVIDER_CHOICES)
    provider_ref = models.CharField(max_length=120, blank=True, default='', db_index=True)
    idempotency_key = models.CharField(max_length=120, unique=True, db_index=True)
    amount_minor = models.PositiveIntegerField()
    currency = models.CharField(max_length=3, default='BDT')
    coupon = models.ForeignKey(
        'Coupon',
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='payments'
    )
    discount_minor = models.PositiveIntegerField(default=0)
    status = models.CharField(
        max_length=25,
        choices=PAYMENT_STATUS_CHOICES,
        default=PAYMENT_STATUS_CREATED,
        db_index=True
    )
    is_gift = models.BooleanField(default=False)
    failure_code = models.CharField(max_length=50, blank=True, default='')
    paid_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Payment {self.id} - {self.user.email} - {self.status} ({self.currency} {self.amount_minor / 100:.2f})"


class PaymentEvent(models.Model):
    """
    Immutable audit log for every payment notification or state change.
    Redacts any sensitive payload keys.
    """
    payment = models.ForeignKey(Payment, on_delete=models.CASCADE, related_name='events')
    kind = models.CharField(max_length=50)
    provider_event_id = models.CharField(max_length=120, db_index=True)
    status_from = models.CharField(max_length=25)
    status_to = models.CharField(max_length=25)
    payload_hash = models.CharField(max_length=64)
    redacted_summary = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['payment', 'provider_event_id'],
                name='unique_payment_provider_event'
            )
        ]

    def __str__(self):
        return f"Event {self.kind}: {self.status_from} -> {self.status_to} on {self.payment_id}"


class ReceiptCounter(models.Model):
    """
    Locked counter ensuring gapless sequential receipt numbers per calendar year.
    """
    year = models.PositiveIntegerField(unique=True)
    last_number = models.PositiveIntegerField(default=0)

    def __str__(self):
        return f"ReceiptCounter ({self.year}: {self.last_number})"


class Receipt(models.Model):
    """
    Human-readable printable receipt record.
    """
    payment = models.OneToOneField(Payment, on_delete=models.CASCADE, related_name='receipt')
    number = models.CharField(max_length=30, unique=True, db_index=True)
    issued_at = models.DateTimeField(auto_now_add=True)
    seller_snapshot = models.JSONField(default=dict)
    line_items = models.JSONField(default=list)
    tax_fields = models.JSONField(default=dict)
    buyer_display_name = models.CharField(max_length=100, blank=True, default='')

    class Meta:
        ordering = ['-issued_at']

    def __str__(self):
        return f"Receipt {self.number} ({self.payment.currency} {self.payment.amount_minor / 100:.2f})"


class Voucher(models.Model):
    """
    Prepaid redemption code generated via gift purchase, admin bulk, or campaigns.
    Uses a 12-character unambiguous charset.
    """
    SOURCE_CHOICES = [
        ('gift_purchase', 'Gift Purchase'),
        ('admin_bulk', 'Admin Bulk Generation'),
        ('campaign', 'Marketing Campaign'),
    ]

    code = models.CharField(max_length=16, unique=True, db_index=True)
    plan = models.ForeignKey(Plan, on_delete=models.PROTECT, related_name='vouchers')
    quantity = models.PositiveIntegerField(default=1, help_text="Number of plan periods granted")
    max_redemptions = models.PositiveIntegerField(default=1)
    redeemed_count = models.PositiveIntegerField(default=0)
    expires_at = models.DateTimeField(db_index=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='created_vouchers'
    )
    source = models.CharField(max_length=30, choices=SOURCE_CHOICES, default='gift_purchase')
    note = models.CharField(max_length=255, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Voucher {self.code} ({self.plan.code}, {self.redeemed_count}/{self.max_redemptions})"

    @property
    def is_expired(self):
        return timezone.now() > self.expires_at

    @property
    def has_capacity(self):
        return self.redeemed_count < self.max_redemptions


class VoucherRedemption(models.Model):
    """
    Audit record linking voucher to redeeming user and the granted entitlement.
    """
    voucher = models.ForeignKey(Voucher, on_delete=models.CASCADE, related_name='redemptions')
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='voucher_redemptions'
    )
    grant = models.ForeignKey(EntitlementGrant, on_delete=models.CASCADE, related_name='voucher_redemption')
    at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-at']
        constraints = [
            models.UniqueConstraint(fields=['voucher', 'user'], name='unique_voucher_user_redemption')
        ]

    def __str__(self):
        return f"{self.user.email} redeemed {self.voucher.code} at {self.at}"


class Coupon(models.Model):
    """
    Promotional discount coupon applicable to checkout quotes.
    """
    code = models.CharField(max_length=30, unique=True, db_index=True)
    percent_off = models.PositiveSmallIntegerField(null=True, blank=True, help_text="Percentage discount (e.g. 20 for 20%)")
    amount_off_minor = models.PositiveIntegerField(null=True, blank=True, help_text="Fixed amount discount in poisha/cents")
    valid_from = models.DateTimeField()
    valid_to = models.DateTimeField()
    max_uses = models.PositiveIntegerField(null=True, blank=True)
    per_user_limit = models.PositiveIntegerField(default=1)
    applicable_plans = models.JSONField(default=list, blank=True, help_text="List of plan codes or empty for all plans")
    created_at = models.DateTimeField(auto_now_add=True)

    def clean(self):
        if not self.percent_off and not self.amount_off_minor:
            raise ValidationError("Coupon must provide either percent_off or amount_off_minor.")
        if self.percent_off and self.percent_off > 100:
            raise ValidationError("Percent off cannot exceed 100%.")

    def __str__(self):
        discount = f"{self.percent_off}%" if self.percent_off else f"{self.amount_off_minor / 100:.2f}"
        return f"Coupon {self.code} (-{discount})"


class CouponUse(models.Model):
    coupon = models.ForeignKey(Coupon, on_delete=models.CASCADE, related_name='uses')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='coupon_uses')
    payment = models.ForeignKey(Payment, on_delete=models.CASCADE, related_name='coupon_uses')
    used_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-used_at']


class ReferralCode(models.Model):
    """
    Unique referral code associated with each registered user.
    """
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='referral_code_profile'
    )
    code = models.CharField(max_length=16, unique=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"ReferralCode {self.code} ({self.user.email})"


class Referral(models.Model):
    """
    Referral link between referrer and referee.
    Reward is granted only after referee completes a qualifying focused study session (>=15 min).
    """
    STATUS_CHOICES = [
        ('pending', 'Pending Qualifying Session'),
        ('rewarded', 'Rewarded'),
        ('rejected', 'Rejected'),
    ]

    referrer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='referrals_sent'
    )
    referee = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='referral_received'
    )
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    rewarded_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.referrer.email} -> {self.referee.email} ({self.status})"


class Subscription(models.Model):
    """
    Optional auto-renewing subscription state tracking (e.g. for Stripe subscriptions).
    """
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='subscriptions'
    )
    provider = models.CharField(max_length=30)
    provider_subscription_id = models.CharField(max_length=120, unique=True, db_index=True)
    status = models.CharField(max_length=30)
    current_period_end = models.DateTimeField()
    cancel_at_period_end = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Subscription {self.provider_subscription_id} - {self.user.email} ({self.status})"


class Refund(models.Model):
    """
    Staff-recorded refund for audit and entitlement adjustment.
    """
    REASON_CHOICES = [
        ('requested_by_customer', 'Requested by Customer'),
        ('duplicate', 'Duplicate Transaction'),
        ('fraudulent', 'Fraudulent'),
        ('other', 'Other Reason'),
    ]

    payment = models.ForeignKey(Payment, on_delete=models.CASCADE, related_name='refunds')
    amount_minor = models.PositiveIntegerField()
    reason = models.CharField(max_length=50, choices=REASON_CHOICES)
    provider_ref = models.CharField(max_length=120, blank=True, default='')
    recorded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='recorded_refunds'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Refund for {self.payment_id}: {self.payment.currency} {self.amount_minor / 100:.2f}"
