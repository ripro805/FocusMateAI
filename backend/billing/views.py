"""
FocusMate AI - Module 11 Billing REST API Views.
Strictly authenticated, throttled, size-limited, and privacy-preserving.
"""

import logging
from datetime import timedelta
from django.shortcuts import get_object_or_404, redirect
from django.utils import timezone
from django.conf import settings
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator

from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.pagination import PageNumberPagination
from rest_framework.throttling import UserRateThrottle, AnonRateThrottle

from .models import Plan, Payment, Receipt, Coupon, ReferralCode, Referral, Subscription
from .serializers import (
    PlanSerializer,
    QuoteRequestSerializer,
    QuoteResponseSerializer,
    CheckoutRequestSerializer,
    PaymentSerializer,
    ReceiptSerializer,
    RedeemVoucherSerializer,
    ClaimReferralSerializer,
)
from .constants import (
    ERROR_CODES,
    PAYMENT_STATUS_PAID,
    PAYMENT_STATUS_PENDING,
    PAYMENT_STATUS_CREATED,
    PAYMENT_STATUS_CANCELLED,
    PAYMENT_STATUS_FAILED,
)
from .engine import price_quote, transition_payment_status
from .services import (
    get_user_entitlements,
    finalize_payment,
    redeem_voucher,
    start_trial,
    claim_referral_code,
    ensure_referral_code,
)
from .providers import get_provider
from core.models import AppConfig

logger = logging.getLogger(__name__)


class VoucherThrottle(UserRateThrottle):
    rate = '5/hour'


class VoucherAnonThrottle(AnonRateThrottle):
    rate = '20/day'


class StandardResultsSetPagination(PageNumberPagination):
    page_size = 15
    page_size_query_param = 'page_size'
    max_page_size = 50


class PublicPlansView(APIView):
    """
    GET /api/v1/billing/plans/
    Public list of active plans with localized names, pricing, and period.
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        app_cfg = AppConfig.get_solo()
        if not app_cfg.payments_enabled:
            return Response({'plans': [], 'payments_enabled': False})

        plans = Plan.objects.filter(active=True).order_by('sort_order', 'price_minor')
        serializer = PlanSerializer(plans, many=True)
        return Response({
            'plans': serializer.data,
            'payments_enabled': True,
        })


class UserEntitlementsView(APIView):
    """
    GET /api/v1/billing/entitlements/
    Returns authenticated user's tier, feature flags, active sources, and upsell eligibility.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        entitlements = get_user_entitlements(user)

        # Non-dark-pattern upsell calculation:
        # 1. No upsell for active premium users
        # 2. None in first 3 completed sessions
        # 3. Maximum once per 7 days cooldown
        upsell_allowed = True
        if entitlements.get('tier') == 'premium':
            upsell_allowed = False
        else:
            completed_sessions = getattr(user, 'study_sessions', None)
            if completed_sessions:
                count = completed_sessions.filter(ended_at__isnull=False).count()
                if count < 3:
                    upsell_allowed = False

            # Check 7-day cooldown from last upsell seen timestamp stored in settings
            profile = getattr(user, 'profile', None)
            if profile and isinstance(profile.settings, dict):
                last_seen_iso = profile.settings.get('lastUpsellSeenAt')
                if last_seen_iso:
                    try:
                        last_seen = timezone.datetime.fromisoformat(last_seen_iso)
                        if timezone.now() - last_seen < timedelta(days=7):
                            upsell_allowed = False
                    except (ValueError, TypeError):
                        pass

        entitlements['upsell_allowed'] = upsell_allowed
        return Response(entitlements)


class PriceQuoteView(APIView):
    """
    POST /api/v1/billing/quote/
    Calculates deterministic price quote with coupon deduction.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = QuoteRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        plan_code = serializer.validated_data['plan_code']
        coupon_code = serializer.validated_data.get('coupon', '').strip().upper()

        plan = get_object_or_404(Plan, code=plan_code, active=True)
        now = timezone.now()

        coupon_data = None
        if coupon_code:
            try:
                coupon = Coupon.objects.get(code=coupon_code)
                coupon_data = {
                    'code': coupon.code,
                    'percent_off': coupon.percent_off,
                    'amount_off_minor': coupon.amount_off_minor,
                    'valid_from': coupon.valid_from,
                    'valid_to': coupon.valid_to,
                }
            except Coupon.DoesNotExist:
                return Response(
                    {'error': {'code': ERROR_CODES['COUPON_INVALID'], 'message': 'Coupon code is invalid or expired.'}},
                    status=status.HTTP_400_BAD_REQUEST
                )

        try:
            quote = price_quote(plan.price_minor, plan.currency, coupon_data, now)
        except ValueError as e:
            return Response(
                {'error': {'code': ERROR_CODES['COUPON_INVALID'], 'message': str(e)}},
                status=status.HTTP_400_BAD_REQUEST
            )

        return Response(quote)


class CheckoutView(APIView):
    """
    POST /api/v1/billing/checkout/
    Creates a payment session and returns gateway redirect URL.
    Verified email required.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        app_cfg = AppConfig.get_solo()
        if not app_cfg.payments_enabled:
            return Response(
                {'error': {'code': ERROR_CODES['PAYMENTS_DISABLED'], 'message': 'Payments are currently disabled for maintenance.'}},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        user = request.user
        if not user.is_email_verified:
            return Response(
                {'error': {'code': ERROR_CODES['EMAIL_VERIFICATION_REQUIRED'], 'message': 'Please verify your email address before initiating checkout.'}},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = CheckoutRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        plan_code = serializer.validated_data['plan_code']
        provider_name = serializer.validated_data['provider'].lower()
        coupon_code = serializer.validated_data.get('coupon', '').strip().upper()
        is_gift = serializer.validated_data.get('gift', False)
        idempotency_key = serializer.validated_data['idempotency_key']

        # Parent accounts rule: parents can ONLY purchase gift vouchers
        if hasattr(user, 'profile') and user.profile.role == 'parent' and not is_gift:
            return Response(
                {'error': {'code': 'PARENT_GIFT_ONLY', 'message': 'Parent accounts may only purchase study passes as gifts for students.'}},
                status=status.HTTP_400_BAD_REQUEST
            )

        enabled_providers = getattr(settings, 'BILLING_ENABLED_PROVIDERS', ['mock'])
        if provider_name not in enabled_providers:
            return Response(
                {'error': {'code': ERROR_CODES['PROVIDER_UNAVAILABLE'], 'message': f"Provider '{provider_name}' is not currently available."}},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check existing payment by idempotency_key
        existing_payment = Payment.objects.filter(idempotency_key=idempotency_key).first()
        if existing_payment:
            if existing_payment.user != user:
                return Response(
                    {'error': {'code': ERROR_CODES['IDEMPOTENCY_CONFLICT'], 'message': 'Idempotency key collision.'}},
                    status=status.HTTP_409_CONFLICT
                )
            if existing_payment.status in (PAYMENT_STATUS_CREATED, PAYMENT_STATUS_PENDING):
                try:
                    provider = get_provider(existing_payment.provider)
                    backend_url = request.build_absolute_uri('/')[:-1]
                    return_urls = {
                        'success': f"{backend_url}/api/v1/billing/return/{existing_payment.provider}/",
                        'fail': f"{backend_url}/api/v1/billing/return/{existing_payment.provider}/",
                        'cancel': f"{backend_url}/api/v1/billing/return/{existing_payment.provider}/",
                        'ipn': f"{backend_url}/api/v1/billing/webhooks/{existing_payment.provider}/",
                    }
                    checkout = provider.create_checkout(existing_payment, return_urls)
                    return Response({
                        'payment_id': existing_payment.id,
                        'redirect_url': checkout['redirect_url'],
                    })
                except Exception:
                    pass

        plan = get_object_or_404(Plan, code=plan_code, active=True)
        now = timezone.now()

        coupon_obj = None
        coupon_data = None
        if coupon_code:
            try:
                coupon_obj = Coupon.objects.get(code=coupon_code)
                coupon_data = {
                    'code': coupon_obj.code,
                    'percent_off': coupon_obj.percent_off,
                    'amount_off_minor': coupon_obj.amount_off_minor,
                    'valid_from': coupon_obj.valid_from,
                    'valid_to': coupon_obj.valid_to,
                }
            except Coupon.DoesNotExist:
                return Response(
                    {'error': {'code': ERROR_CODES['COUPON_INVALID'], 'message': 'Coupon code is invalid or expired.'}},
                    status=status.HTTP_400_BAD_REQUEST
                )

        quote = price_quote(plan.price_minor, plan.currency, coupon_data, now)

        payment = Payment.objects.create(
            user=user,
            plan=plan,
            provider=provider_name,
            idempotency_key=idempotency_key,
            amount_minor=quote['final_price_minor'],
            currency=quote['currency'],
            coupon=coupon_obj,
            discount_minor=quote['discount_minor'],
            status=PAYMENT_STATUS_CREATED,
            is_gift=is_gift,
        )

        try:
            provider = get_provider(provider_name)
            backend_url = request.build_absolute_uri('/')[:-1]
            return_urls = {
                'success': f"{backend_url}/api/v1/billing/return/{provider_name}/",
                'fail': f"{backend_url}/api/v1/billing/return/{provider_name}/",
                'cancel': f"{backend_url}/api/v1/billing/return/{provider_name}/",
                'ipn': f"{backend_url}/api/v1/billing/webhooks/{provider_name}/",
            }
            checkout_info = provider.create_checkout(payment, return_urls)
            payment.status = PAYMENT_STATUS_PENDING
            payment.provider_ref = checkout_info.get('provider_ref', '')
            payment.save(update_fields=['status', 'provider_ref', 'updated_at'])

            return Response({
                'payment_id': payment.id,
                'redirect_url': checkout_info['redirect_url'],
            }, status=status.HTTP_201_CREATED)
        except Exception as e:
            logger.error(f"[Billing] Provider {provider_name} checkout failed: {e}")
            payment.status = PAYMENT_STATUS_FAILED
            payment.failure_code = 'INITIATION_FAILED'
            payment.save(update_fields=['status', 'failure_code', 'updated_at'])
            return Response(
                {'error': {'code': ERROR_CODES['PROVIDER_UNAVAILABLE'], 'message': f"Payment gateway error: {str(e)}"}},
                status=status.HTTP_502_BAD_GATEWAY
            )


class PaymentStatusView(APIView):
    """
    GET /api/v1/billing/payments/{id}/
    Returns payment status for the return / status polling page (own payments only).
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        payment = get_object_or_404(Payment, id=pk, user=request.user)
        serializer = PaymentSerializer(payment)
        return Response(serializer.data)


class PaymentHistoryView(APIView):
    """
    GET /api/v1/billing/payments/
    Paginated history of own payments.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        payments = Payment.objects.filter(user=request.user).order_by('-created_at')
        paginator = StandardResultsSetPagination()
        page = paginator.paginate_queryset(payments, request)
        serializer = PaymentSerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)


class ReceiptDetailView(APIView):
    """
    GET /api/v1/billing/receipts/{payment_id}/
    Printable receipt for completed payment (own only).
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, payment_id):
        payment = get_object_or_404(Payment, id=payment_id, user=request.user)
        if not hasattr(payment, 'receipt'):
            return Response(
                {'error': {'code': 'RECEIPT_NOT_FOUND', 'message': 'Receipt not generated or payment is not paid.'}},
                status=status.HTTP_404_NOT_FOUND
            )
        serializer = ReceiptSerializer(payment.receipt)
        return Response(serializer.data)


@method_decorator(csrf_exempt, name='dispatch')
class WebhookNotificationView(APIView):
    """
    POST /api/v1/billing/webhooks/{provider}/
    Public, CSRF-exempt IPN / Webhook notification endpoint.
    Idempotent, rate-limited, and payload-redacting.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request, provider):
        provider_name = provider.lower()
        try:
            prov = get_provider(provider_name)
        except ValueError:
            return Response({'error': 'Unknown provider'}, status=status.HTTP_404_NOT_FOUND)

        # Include raw body for Stripe signature validation
        data = request.data.copy() if hasattr(request.data, 'copy') else dict(request.data)
        data['_raw_body'] = request.body

        result = prov.verify_notification(data, request.headers)
        if not result.is_valid:
            logger.warning(f"[Billing Webhook] Invalid notification from {provider_name}: {result.error_message}")
            return Response({'received': False, 'error': result.error_message}, status=status.HTTP_400_BAD_REQUEST)

        # Locate payment by provider_ref or tran_id
        payment = None
        tran_id = result.redacted_summary.get('tran_id') or result.redacted_summary.get('payment_id') or result.provider_ref
        if tran_id:
            try:
                payment = Payment.objects.filter(id=tran_id).first()
            except Exception:
                pass
        if not payment and result.provider_ref:
            payment = Payment.objects.filter(provider_ref=result.provider_ref).first()

        if not payment:
            logger.warning(f"[Billing Webhook] Payment not found for event {result.provider_event_id}")
            return Response({'received': True, 'matched': False})

        if result.status_to == PAYMENT_STATUS_PAID:
            finalize_payment(
                payment.id,
                provider_event_id=result.provider_event_id,
                provider_ref=result.provider_ref,
                validated_amount_minor=result.amount_minor if result.amount_minor > 0 else payment.amount_minor,
                validated_currency=result.currency or payment.currency,
                redacted_summary=result.redacted_summary,
            )
        elif result.status_to in (PAYMENT_STATUS_FAILED, PAYMENT_STATUS_CANCELLED):
            payment.status = result.status_to
            payment.save(update_fields=['status', 'updated_at'])

        return Response({'received': True, 'payment_id': str(payment.id)})


class ProviderReturnLandingView(APIView):
    """
    GET /api/v1/billing/return/{provider}/
    Provider browser redirect landing: validates nothing, safely forwards user to app return status page.
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request, provider):
        payment_id = (
            request.GET.get('payment') or
            request.GET.get('tran_id') or
            request.GET.get('paymentID') or
            request.GET.get('session_id') or
            ''
        )
        status_param = request.GET.get('status', 'check')
        frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:5173')
        target_url = f"{frontend_url}/app/billing/return?payment={payment_id}&provider={provider}&result={status_param}"
        return redirect(target_url)

    def post(self, request, provider):
        """Some providers (like SSLCommerz) POST back to return URLs."""
        payment_id = (
            request.data.get('tran_id') or
            request.data.get('payment') or
            request.GET.get('payment') or
            ''
        )
        status_param = request.data.get('status', 'check')
        frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:5173')
        target_url = f"{frontend_url}/app/billing/return?payment={payment_id}&provider={provider}&result={status_param}"
        return redirect(target_url)


class RedeemVoucherView(APIView):
    """
    POST /api/v1/billing/vouchers/redeem/
    Redeems a study pass voucher.
    Strictly rate limited to 5/hour per user and 20/day per IP.
    """
    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = [VoucherThrottle, VoucherAnonThrottle]

    def post(self, request):
        serializer = RedeemVoucherSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        code = serializer.validated_data['code']
        try:
            grant = redeem_voucher(request.user, code)
            return Response({
                'success': True,
                'message': 'Voucher redeemed successfully! Premium access active.',
                'ends_at': grant.ends_at.isoformat(),
            })
        except ValueError as e:
            err_code = str(e)
            return Response(
                {'error': {'code': err_code, 'message': 'The voucher code is invalid, expired, or already used.'}},
                status=status.HTTP_400_BAD_REQUEST
            )


class StartTrialView(APIView):
    """
    POST /api/v1/billing/trial/start/
    Activates complimentary 14-day study trial once per account.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            grant = start_trial(request.user)
            return Response({
                'success': True,
                'message': 'Trial activated! Enjoy full premium study tools.',
                'ends_at': grant.ends_at.isoformat(),
            })
        except ValueError as e:
            err_code = str(e)
            if err_code == 'EMAIL_VERIFICATION_REQUIRED':
                return Response(
                    {'error': {'code': ERROR_CODES['EMAIL_VERIFICATION_REQUIRED'], 'message': 'Please verify your email before starting your trial.'}},
                    status=status.HTTP_403_FORBIDDEN
                )
            return Response(
                {'error': {'code': ERROR_CODES['TRIAL_ALREADY_USED'], 'message': 'Free trial has already been used on this account.'}},
                status=status.HTTP_400_BAD_REQUEST
            )


class ReferralMeView(APIView):
    """
    GET /api/v1/billing/referral/me/
    Returns authenticated user's referral code and reward statistics.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        ref_obj = ensure_referral_code(request.user)
        rewarded_count = Referral.objects.filter(referrer=request.user, status='rewarded').count()
        pending_count = Referral.objects.filter(referrer=request.user, status='pending').count()

        return Response({
            'code': ref_obj.code,
            'rewarded_count': rewarded_count,
            'pending_count': pending_count,
        })


class ClaimReferralView(APIView):
    """
    POST /api/v1/billing/referral/claim/
    Associates referee with a referral code.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ClaimReferralSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        code = serializer.validated_data['code']
        try:
            referral = claim_referral_code(request.user, code)
            return Response({
                'success': True,
                'message': 'Referral code linked! Complete a 15-minute focused session to unlock rewards.',
            })
        except ValueError as e:
            err_code = str(e)
            return Response(
                {'error': {'code': err_code, 'message': 'Referral code is invalid or cannot be applied.'}},
                status=status.HTTP_400_BAD_REQUEST
            )


class SubscriptionCancelView(APIView):
    """
    POST /api/v1/billing/subscription/cancel/
    Cancels auto-renewing subscription at period end (Stripe).
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        sub = Subscription.objects.filter(user=request.user, status='active').first()
        if not sub:
            return Response(
                {'error': {'code': 'NO_ACTIVE_SUBSCRIPTION', 'message': 'No active auto-renewing subscription found.'}},
                status=status.HTTP_404_NOT_FOUND
            )

        sub.cancel_at_period_end = True
        sub.save(update_fields=['cancel_at_period_end', 'updated_at'])

        return Response({
            'success': True,
            'message': 'Subscription auto-renew cancelled. Access remains active until period end.',
            'ends_at': sub.current_period_end.isoformat(),
        })
