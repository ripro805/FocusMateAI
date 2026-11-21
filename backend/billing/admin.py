import csv
from django.contrib import admin
from django.http import HttpResponse
from django.utils.html import format_html
from django.utils import timezone
from .models import (
    Plan,
    PlanConfig,
    EntitlementGrant,
    Payment,
    PaymentEvent,
    Receipt,
    Voucher,
    VoucherRedemption,
    Coupon,
    CouponUse,
    ReferralCode,
    Referral,
    Subscription,
    Refund,
)
from .services import generate_voucher_code, invalidate_entitlements_cache


@admin.register(Plan)
class PlanAdmin(admin.ModelAdmin):
    list_display = ['code', 'name_en', 'name_bn', 'period_days', 'price_display', 'active', 'kind', 'sort_order']
    list_filter = ['active', 'kind', 'currency']
    search_fields = ['code', 'name_en', 'name_bn']

    def price_display(self, obj):
        return f"{obj.currency} {obj.price_minor / 100:.2f}"
    price_display.short_description = 'Price'

    def changelist_view(self, request, extra_context=None):
        extra_context = extra_context or {}
        extra_context['title'] = (
            "⚠️ NOTICE: Seeded prices are EXAMPLES. Please configure real prices before accepting live payments."
        )
        return super().changelist_view(request, extra_context=extra_context)


@admin.register(PlanConfig)
class PlanConfigAdmin(admin.ModelAdmin):
    list_display = ['__str__', 'updated_at']

    def has_add_permission(self, request):
        return not PlanConfig.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(EntitlementGrant)
class EntitlementGrantAdmin(admin.ModelAdmin):
    list_display = ['user', 'source', 'plan_code', 'starts_at', 'ends_at', 'is_active', 'created_at']
    list_filter = ['source', 'plan_code']
    search_fields = ['user__email', 'note']
    readonly_fields = ['created_at']

    def save_model(self, request, obj, form, change):
        if not change and not obj.source:
            obj.source = 'admin_grant'
        super().save_model(request, obj, form, change)
        invalidate_entitlements_cache(obj.user_id)


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'plan', 'provider', 'amount_display', 'status', 'is_gift', 'created_at']
    list_filter = ['status', 'provider', 'currency', 'is_gift']
    search_fields = ['id', 'user__email', 'provider_ref', 'idempotency_key']
    readonly_fields = [
        'id', 'user', 'plan', 'provider', 'provider_ref', 'idempotency_key',
        'amount_minor', 'currency', 'discount_minor', 'coupon', 'status',
        'is_gift', 'failure_code', 'paid_at', 'created_at', 'updated_at'
    ]

    def amount_display(self, obj):
        return f"{obj.currency} {obj.amount_minor / 100:.2f}"
    amount_display.short_description = 'Amount'

    def has_add_permission(self, request):
        return False


@admin.register(PaymentEvent)
class PaymentEventAdmin(admin.ModelAdmin):
    list_display = ['payment', 'kind', 'status_from', 'status_to', 'provider_event_id', 'created_at']
    search_fields = ['payment__id', 'provider_event_id']
    readonly_fields = [
        'payment', 'kind', 'provider_event_id', 'status_from', 'status_to',
        'payload_hash', 'redacted_summary', 'created_at'
    ]

    def has_add_permission(self, request):
        return False


@admin.register(Receipt)
class ReceiptAdmin(admin.ModelAdmin):
    list_display = ['number', 'payment', 'buyer_display_name', 'issued_at']
    search_fields = ['number', 'payment__id', 'buyer_display_name']
    readonly_fields = [
        'number', 'payment', 'issued_at', 'seller_snapshot',
        'line_items', 'tax_fields', 'buyer_display_name'
    ]

    def has_add_permission(self, request):
        return False


@admin.action(description="Export Selected Vouchers to CSV")
def export_vouchers_csv(modeladmin, request, queryset):
    response = HttpResponse(content_type='text/csv')
    response['Content-Disposition'] = f'attachment; filename="vouchers_{timezone.now().strftime("%Y%m%d_%H%M%S")}.csv"'
    writer = csv.writer(response)
    writer.writerow(['code', 'plan', 'quantity', 'max_redemptions', 'redeemed_count', 'expires_at', 'source'])
    for v in queryset:
        writer.writerow([v.code, v.plan.code, v.quantity, v.max_redemptions, v.redeemed_count, v.expires_at.isoformat(), v.source])
    return response


@admin.register(Voucher)
class VoucherAdmin(admin.ModelAdmin):
    list_display = ['code', 'plan', 'redeemed_count', 'max_redemptions', 'expires_at', 'source', 'created_at']
    list_filter = ['source', 'plan']
    search_fields = ['code', 'note']
    actions = [export_vouchers_csv]


@admin.register(VoucherRedemption)
class VoucherRedemptionAdmin(admin.ModelAdmin):
    list_display = ['voucher', 'user', 'at']
    search_fields = ['voucher__code', 'user__email']
    readonly_fields = ['voucher', 'user', 'grant', 'at']

    def has_add_permission(self, request):
        return False


@admin.register(Coupon)
class CouponAdmin(admin.ModelAdmin):
    list_display = ['code', 'percent_off', 'amount_off_minor', 'valid_from', 'valid_to', 'max_uses', 'per_user_limit']
    search_fields = ['code']


@admin.register(CouponUse)
class CouponUseAdmin(admin.ModelAdmin):
    list_display = ['coupon', 'user', 'payment', 'used_at']
    readonly_fields = ['coupon', 'user', 'payment', 'used_at']

    def has_add_permission(self, request):
        return False


@admin.register(ReferralCode)
class ReferralCodeAdmin(admin.ModelAdmin):
    list_display = ['user', 'code', 'created_at']
    search_fields = ['user__email', 'code']


@admin.register(Referral)
class ReferralAdmin(admin.ModelAdmin):
    list_display = ['referrer', 'referee', 'status', 'rewarded_at', 'created_at']
    list_filter = ['status']
    search_fields = ['referrer__email', 'referee__email']


@admin.register(Refund)
class RefundAdmin(admin.ModelAdmin):
    list_display = ['payment', 'amount_minor', 'reason', 'recorded_by', 'created_at']
    list_filter = ['reason']
    search_fields = ['payment__id', 'provider_ref']
