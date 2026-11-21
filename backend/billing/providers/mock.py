"""
FocusMate AI - Mock Sandbox Payment Provider Adapter.
Deterministic test adapter for sandbox and unit/e2e testing.
"""

import hashlib
import json
from typing import Any, Dict, Optional
from django.conf import settings
from .base import BasePaymentProvider, ProviderNotificationResult
from billing.constants import (
    PAYMENT_STATUS_PAID,
    PAYMENT_STATUS_FAILED,
    PAYMENT_STATUS_CANCELLED,
    PAYMENT_STATUS_PENDING,
)


class MockPaymentProvider(BasePaymentProvider):
    name = 'mock'

    def create_checkout(self, payment: Any, return_urls: Dict[str, str]) -> Dict[str, str]:
        frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:5173')
        provider_ref = f"MOCK_{payment.id.hex[:12].upper()}"
        redirect_url = (
            f"{frontend_url}/mock-gateway/?payment={payment.id}"
            f"&amount={payment.amount_minor}&currency={payment.currency}"
            f"&provider=mock&ref={provider_ref}"
        )
        return {
            'redirect_url': redirect_url,
            'provider_ref': provider_ref,
        }

    def verify_notification(
        self,
        request_data: Dict[str, Any],
        headers: Optional[Dict[str, str]] = None
    ) -> ProviderNotificationResult:
        payment_id = str(request_data.get('payment_id', ''))
        raw_status = request_data.get('status', 'success')
        provider_ref = request_data.get('provider_ref', f"MOCK_{payment_id[:12]}")
        provider_event_id = request_data.get(
            'provider_event_id',
            f"evt_mock_{payment_id[:8]}_{raw_status}"
        )
        amount_minor = int(request_data.get('amount_minor', 0))
        currency = request_data.get('currency', 'BDT')

        # Redact any sensitive keys if present
        redacted = {
            'provider': 'mock',
            'payment_id': payment_id,
            'status': raw_status,
            'amount_minor': amount_minor,
            'currency': currency,
        }
        payload_hash = hashlib.sha256(
            json.dumps(redacted, sort_keys=True).encode('utf-8')
        ).hexdigest()

        status_to = self.normalize_status(raw_status)

        return ProviderNotificationResult(
            provider_event_id=provider_event_id,
            status_to=status_to,
            amount_minor=amount_minor,
            currency=currency,
            payload_hash=payload_hash,
            redacted_summary=redacted,
            provider_ref=provider_ref,
            is_valid=True,
        )

    def query_status(self, provider_ref: str) -> Dict[str, Any]:
        return {
            'status': PAYMENT_STATUS_PAID if 'PAID' in provider_ref.upper() else PAYMENT_STATUS_PENDING,
            'amount_minor': 0,
            'currency': 'BDT',
            'provider_ref': provider_ref,
        }

    def normalize_status(self, raw_status: str) -> str:
        s = raw_status.lower()
        if s in ('success', 'paid', 'valid'):
            return PAYMENT_STATUS_PAID
        elif s in ('failed', 'fail'):
            return PAYMENT_STATUS_FAILED
        elif s in ('cancelled', 'cancel'):
            return PAYMENT_STATUS_CANCELLED
        return PAYMENT_STATUS_PENDING
