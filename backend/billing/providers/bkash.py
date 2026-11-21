"""
FocusMate AI - bKash Tokenized Checkout Provider Adapter.
Official Documentation: https://developer.bka.sh/docs/checkout-process-tokenized-version
Checked Date: 2026-11-21
Environment-driven credentials: BKASH_APP_KEY, BKASH_APP_SECRET, BKASH_USERNAME, BKASH_PASSWORD, BKASH_IS_SANDBOX.
"""

import hashlib
import json
import logging
from typing import Any, Dict, Optional
import requests
from django.conf import settings
from .base import BasePaymentProvider, ProviderNotificationResult
from billing.constants import (
    PAYMENT_STATUS_PAID,
    PAYMENT_STATUS_FAILED,
    PAYMENT_STATUS_CANCELLED,
    PAYMENT_STATUS_PENDING,
)

logger = logging.getLogger(__name__)


class BkashProvider(BasePaymentProvider):
    name = 'bkash'

    def __init__(self):
        self.app_key = getattr(settings, 'BKASH_APP_KEY', '')
        self.app_secret = getattr(settings, 'BKASH_APP_SECRET', '')
        self.username = getattr(settings, 'BKASH_USERNAME', '')
        self.password = getattr(settings, 'BKASH_PASSWORD', '')
        self.is_sandbox = getattr(settings, 'BKASH_IS_SANDBOX', True)
        self.base_url = (
            'https://tokenized.sandbox.bka.sh/v1.2.0-beta'
            if self.is_sandbox
            else 'https://tokenized.pay.bka.sh/v1.2.0-beta'
        )

    def _get_id_token(self) -> Optional[str]:
        """Obtains short-lived bearer token from bKash."""
        url = f"{self.base_url}/tokenized/checkout/token/grant"
        headers = {
            'username': self.username,
            'password': self.password,
            'Content-Type': 'application/json',
        }
        body = {
            'app_key': self.app_key,
            'app_secret': self.app_secret,
        }
        try:
            resp = requests.post(url, json=body, headers=headers, timeout=10)
            if resp.status_code == 200:
                data = resp.json()
                return data.get('id_token')
        except requests.RequestException as e:
            logger.warning(f"[bKash] Grant token request failed: {e.__class__.__name__}")
        return None

    def create_checkout(self, payment: Any, return_urls: Dict[str, str]) -> Dict[str, str]:
        token = self._get_id_token()
        if not token:
            raise RuntimeError("bKash token generation failed. Check credentials or sandbox connectivity.")

        url = f"{self.base_url}/tokenized/checkout/create"
        headers = {
            'authorization': token,
            'x-app-key': self.app_key,
            'Content-Type': 'application/json',
        }
        amount_major = f"{payment.amount_minor / 100:.2f}"
        callback_url = return_urls.get('callback', return_urls.get('ipn', ''))

        body = {
            'mode': '0011',
            'payerReference': str(payment.user.id),
            'callbackURL': callback_url,
            'amount': amount_major,
            'currency': payment.currency or 'BDT',
            'intent': 'sale',
            'merchantInvoiceNumber': str(payment.id)[:20],
        }

        try:
            resp = requests.post(url, json=body, headers=headers, timeout=10)
            if resp.status_code == 200:
                data = resp.json()
                if data.get('statusCode') == '0000' and data.get('bkashURL'):
                    return {
                        'redirect_url': data['bkashURL'],
                        'provider_ref': data.get('paymentID', str(payment.id)),
                    }
                else:
                    msg = data.get('statusMessage', 'bKash returned an error')
                    raise RuntimeError(f"bKash checkout creation failed: {msg}")
        except requests.RequestException as e:
            raise RuntimeError(f"bKash connection failed: {e.__class__.__name__}")

        raise RuntimeError("bKash create payment failed with non-200 status.")

    def verify_notification(
        self,
        request_data: Dict[str, Any],
        headers: Optional[Dict[str, str]] = None
    ) -> ProviderNotificationResult:
        payment_id = request_data.get('paymentID') or request_data.get('payment_id')
        status = request_data.get('status', '')

        if not payment_id:
            return ProviderNotificationResult(
                provider_event_id=f"bkash_err_{status}",
                status_to=PAYMENT_STATUS_FAILED,
                amount_minor=0,
                currency='BDT',
                payload_hash='',
                redacted_summary={'error': 'Missing paymentID'},
                provider_ref='',
                is_valid=False,
                error_message='Missing paymentID',
            )

        # In bKash tokenized flow, when callback triggers with status=success, we must call execute API
        execute_status = PAYMENT_STATUS_FAILED
        trx_id = ''
        amount_minor = 0

        token = self._get_id_token()
        if token and status.lower() == 'success':
            url = f"{self.base_url}/tokenized/checkout/execute"
            exec_headers = {
                'authorization': token,
                'x-app-key': self.app_key,
                'Content-Type': 'application/json',
            }
            try:
                resp = requests.post(url, json={'paymentID': payment_id}, headers=exec_headers, timeout=10)
                if resp.status_code == 200:
                    exec_data = resp.json()
                    if exec_data.get('statusCode') == '0000' and exec_data.get('transactionStatus') == 'Completed':
                        execute_status = PAYMENT_STATUS_PAID
                        trx_id = exec_data.get('trxID', '')
                        try:
                            amount_minor = int(round(float(exec_data.get('amount', 0)) * 100))
                        except (ValueError, TypeError):
                            amount_minor = 0
            except requests.RequestException:
                pass
        elif status.lower() in ('cancel', 'cancelled'):
            execute_status = PAYMENT_STATUS_CANCELLED
        elif status.lower() in ('failure', 'failed'):
            execute_status = PAYMENT_STATUS_FAILED

        is_valid = execute_status == PAYMENT_STATUS_PAID
        provider_event_id = trx_id or f"bkash_{payment_id}_{status}"

        redacted = {
            'provider': 'bkash',
            'paymentID': payment_id,
            'trxID': trx_id,
            'status': execute_status,
            'amount_minor': amount_minor,
            'currency': 'BDT',
        }
        payload_hash = hashlib.sha256(
            json.dumps(redacted, sort_keys=True).encode('utf-8')
        ).hexdigest()

        return ProviderNotificationResult(
            provider_event_id=provider_event_id,
            status_to=execute_status,
            amount_minor=amount_minor,
            currency='BDT',
            payload_hash=payload_hash,
            redacted_summary=redacted,
            provider_ref=payment_id,
            is_valid=is_valid,
        )

    def query_status(self, provider_ref: str) -> Dict[str, Any]:
        token = self._get_id_token()
        if token:
            url = f"{self.base_url}/tokenized/checkout/payment/status"
            headers = {
                'authorization': token,
                'x-app-key': self.app_key,
                'Content-Type': 'application/json',
            }
            try:
                resp = requests.post(url, json={'paymentID': provider_ref}, headers=headers, timeout=10)
                if resp.status_code == 200:
                    data = resp.json()
                    status = data.get('transactionStatus', '')
                    try:
                        amount_minor = int(round(float(data.get('amount', 0)) * 100))
                    except (ValueError, TypeError):
                        amount_minor = 0
                    return {
                        'status': self.normalize_status(status),
                        'amount_minor': amount_minor,
                        'currency': data.get('currency', 'BDT'),
                        'provider_ref': data.get('trxID', provider_ref),
                    }
            except Exception:
                pass
        return {
            'status': PAYMENT_STATUS_PENDING,
            'amount_minor': 0,
            'currency': 'BDT',
            'provider_ref': provider_ref,
        }

    def normalize_status(self, raw_status: str) -> str:
        s = raw_status.lower()
        if s in ('completed', 'success', 'paid'):
            return PAYMENT_STATUS_PAID
        elif s in ('failed', 'failure'):
            return PAYMENT_STATUS_FAILED
        elif s in ('cancel', 'cancelled'):
            return PAYMENT_STATUS_CANCELLED
        return PAYMENT_STATUS_PENDING
