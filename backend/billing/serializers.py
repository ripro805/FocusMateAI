"""
FocusMate AI - Module 11 Billing Serializers.
Input validation and response schemas for billing and payments REST API.
"""

from rest_framework import serializers
from .models import Plan, Payment, Receipt, Voucher
from .constants import ERROR_CODES


class PlanSerializer(serializers.ModelSerializer):
    price_major = serializers.FloatField(read_only=True)

    class Meta:
        model = Plan
        fields = [
            'code',
            'name_bn',
            'name_en',
            'description_bn',
            'description_en',
            'period_days',
            'price_minor',
            'price_major',
            'currency',
            'kind',
            'sort_order',
        ]


class QuoteRequestSerializer(serializers.Serializer):
    plan_code = serializers.CharField(max_length=50)
    coupon = serializers.CharField(max_length=30, required=False, allow_blank=True, default='')


class QuoteResponseSerializer(serializers.Serializer):
    original_price_minor = serializers.IntegerField()
    discount_minor = serializers.IntegerField()
    final_price_minor = serializers.IntegerField()
    currency = serializers.CharField(max_length=3)
    coupon_code = serializers.CharField(allow_null=True)


class CheckoutRequestSerializer(serializers.Serializer):
    plan_code = serializers.CharField(max_length=50)
    provider = serializers.ChoiceField(choices=['mock', 'sslcommerz', 'bkash', 'stripe'])
    coupon = serializers.CharField(max_length=30, required=False, allow_blank=True, default='')
    gift = serializers.BooleanField(default=False)
    idempotency_key = serializers.CharField(max_length=120)


class PaymentSerializer(serializers.ModelSerializer):
    plan_code = serializers.CharField(source='plan.code', read_only=True)
    plan_name_en = serializers.CharField(source='plan.name_en', read_only=True)
    plan_name_bn = serializers.CharField(source='plan.name_bn', read_only=True)
    voucher_code = serializers.SerializerMethodField()

    class Meta:
        model = Payment
        fields = [
            'id',
            'plan_code',
            'plan_name_en',
            'plan_name_bn',
            'provider',
            'provider_ref',
            'amount_minor',
            'currency',
            'status',
            'is_gift',
            'voucher_code',
            'failure_code',
            'paid_at',
            'created_at',
        ]

    def get_voucher_code(self, obj):
        if obj.is_gift and obj.status == 'paid':
            v = Voucher.objects.filter(note__icontains=str(obj.id)).first()
            return v.code if v else None
        return None


class ReceiptSerializer(serializers.ModelSerializer):
    payment_id = serializers.UUIDField(source='payment.id', read_only=True)
    amount_minor = serializers.IntegerField(source='payment.amount_minor', read_only=True)
    currency = serializers.CharField(source='payment.currency', read_only=True)
    plan_name = serializers.CharField(source='payment.plan.name_en', read_only=True)

    class Meta:
        model = Receipt
        fields = [
            'number',
            'payment_id',
            'issued_at',
            'seller_snapshot',
            'line_items',
            'tax_fields',
            'buyer_display_name',
            'amount_minor',
            'currency',
            'plan_name',
        ]


class RedeemVoucherSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=32)

    def validate_code(self, value):
        cleaned = value.strip().replace(' ', '').replace('-', '').upper()
        if len(cleaned) < 8 or len(cleaned) > 20:
            raise serializers.ValidationError("Invalid voucher code format.")
        return cleaned


class ClaimReferralSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=32)

    def validate_code(self, value):
        cleaned = value.strip().upper()
        if len(cleaned) < 4:
            raise serializers.ValidationError("Invalid referral code.")
        return cleaned
