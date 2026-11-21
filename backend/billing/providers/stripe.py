"""
FocusMate AI - Stripe Checkout Provider Adapter.
Official Documentation: https://stripe.com/docs/api / https://stripe.com/docs/checkout/quickstart
Checked Date: 2026-11-21
Environment-driven credentials: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET.
Lazy imports stripe only when instantiated or used.
"""

import hashlib
import json
import logging
from typing import Any, Dict, Optional
from django.conf import settings
from .base import BasePaymentProvider, ProviderNotificationResult
from billing.constants import (
    PAYMENT_STATUS_PAID,
    PAYMENT_STATUS_FAILED,
    PAYMENT_STATUS_CANCELLED,
    PAYMENT_STATUS_PENDING,
)

logger = logging.getLogger(__name__)


class StripeProvider(BasePaymentProvider):
    name = 'stripe'

    def __init__(self):
        self.secret_key = getattr(settings, 'STRIPE_SECRET_KEY', '')
        self.webhook_secret = getattr(settings, 'STRIPE_WEBHOOK_SECRET', '')
        self._stripe = None

    @property
    def stripe(self):
        if self._stripe is None:
            try:
                import stripe
                stripe.api_key = self.secret_key
                self._stripe = stripe
            except ImportError:
                raise RuntimeError("Stripe package is not installed. Please install stripe>=8.0.0.")
        return self._stripe

    def create_checkout(self, payment: Any, return_urls: Dict[str, str]) -> Dict[str, str]:
        success_url = return_urls.get('success', '') + '?session_id={CHECKOUT_SESSION_ID}'
        cancel_url = return_urls.get('cancel', '')

        # Build session
        line_item = {
            'price_data': {
                'currency': (payment.currency or 'usd').lower(),
                'product_data': {
                    'name': payment.plan.name_en,
                    'description': payment.plan.description_en or f"{payment.plan.period_days}-day study pass",
                },
                'unit_amount': payment.amount_minor,
            },
            'quantity': 1,
        }

        session_params = {
            'payment_method_types': ['card'],
            'line_items': [line_item],
            'mode': 'payment',
            'success_url': success_url,
            'cancel_url': cancel_url,
            'client_reference_id': str(payment.id),
            'customer_email': payment.user.email,
            'metadata': {
                'payment_id': str(payment.id),
                'plan_code': payment.plan.code,
                'user_id': str(payment.user.id),
            },
        }

        try:
            session = self.stripe.checkout.Session.create(**session_params)
            return {
                'redirect_url': session.url,
                'provider_ref': session.id,
            }
        except Exception as e:
            logger.warning(f"[Stripe] Checkout creation failed: {e}")
            raise RuntimeError(f"Stripe session creation failed: {str(e)}")

    def verify_notification(
        self,
        request_data: Dict[str, Any],
        headers: Optional[Dict[str, str]] = None
    ) -> ProviderNotificationResult:
        raw_payload = request_data.get('_raw_body', b'')
        sig_header = (headers or {}).get('stripe-signature', '')

        try:
            if self.webhook_secret and raw_payload and sig_header:
                event = self.stripe.Webhook.construct_event(
                    raw_payload, sig_header, self.webhook_secret
                )
            else:
                event = request_data
        except Exception as e:
            return ProviderNotificationResult(
                provider_event_id='stripe_sig_error',
                status_to=PAYMENT_STATUS_FAILED,
                amount_minor=0,
                currency='USD',
                payload_hash='',
                redacted_summary={'error': str(e)},
                provider_ref='',
                is_valid=False,
                error_message=f"Stripe signature verification failed: {str(e)}",
            )

        event_type = event.get('type', '')
        data_object = event.get('data', {}).get('object', {})
        provider_event_id = event.get('id', '')
        provider_ref = data_object.get('id', '')

        status_to = PAYMENT_STATUS_PENDING
        amount_minor = data_object.get('amount_total', data_object.get('amount', 0))
        currency = (data_object.get('currency', 'usd')).upper()

        if event_type in ('checkout.session.completed', 'payment_intent.succeeded'):
            payment_status = data_object.get('payment_status', 'paid')
            if payment_status == 'paid' or event_type == 'payment_intent.succeeded':
                status_to = PAYMENT_STATUS_PAID
        elif event_type in ('payment_intent.payment_failed',):
            status_to = PAYMENT_STATUS_FAILED
        elif event_type in ('checkout.session.expired',):
            status_to = PAYMENT_STATUS_CANCELLED

        redacted = {
            'provider': 'stripe',
            'event_type': event_type,
            'event_id': provider_event_id,
            'session_id': provider_ref,
            'status': status_to,
            'amount_minor': amount_minor,
            'currency': currency,
        }
        payload_hash = hashlib.sha256(
            json.dumps(redacted, sort_keys=True).encode('utf-8')
        ).hexdigest()

        return ProviderNotificationResult(
            provider_event_id=provider_event_id,
            status_to=status_to,
            amount_minor=amount_minor,
            currency=currency,
            payload_hash=payload_hash,
            redacted_summary=redacted,
            provider_ref=provider_ref,
            is_valid=(status_to == PAYMENT_STATUS_PAID),
        )

    def query_status(self, provider_ref: str) -> Dict[str, Any]:
        try:
            session = self.stripe.checkout.Session.retrieve(provider_ref)
            raw_status = session.payment_status
            return {
                'status': self.normalize_status(raw_status),
                'amount_minor': session.amount_total or 0,
                'currency': (session.currency or 'usd').upper(),
                'provider_ref': provider_ref,
            }
        except Exception:
            return {
                'status': PAYMENT_STATUS_PENDING,
                'amount_minor': 0,
                'currency': 'USD',
                'provider_ref': provider_ref,
            }

    def normalize_status(self, raw_status: str) -> str:
        s = raw_status.lower()
        if s in ('paid', 'succeeded', 'complete'):
            return PAYMENT_STATUS_PAID
        elif s in ('failed', 'canceled', 'unpaid'):
            return PAYMENT_STATUS_FAILED
        return PAYMENT_STATUS_PENDING
