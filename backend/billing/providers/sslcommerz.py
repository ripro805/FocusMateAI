"""
FocusMate AI - SSLCommerz Payment Provider Adapter.
Official Documentation: https://developer.sslcommerz.com/doc/v4/
Checked Date: 2026-11-21
Environment-driven credentials: SSLCOMMERZ_STORE_ID, SSLCOMMERZ_STORE_PASSWD, SSLCOMMERZ_IS_SANDBOX.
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


class SSLCommerzProvider(BasePaymentProvider):
    name = 'sslcommerz'

    def __init__(self):
        self.store_id = getattr(settings, 'SSLCOMMERZ_STORE_ID', '')
        self.store_passwd = getattr(settings, 'SSLCOMMERZ_STORE_PASSWD', '')
        self.is_sandbox = getattr(settings, 'SSLCOMMERZ_IS_SANDBOX', True)
        self.base_url = (
            'https://sandbox.sslcommerz.com'
            if self.is_sandbox
            else 'https://securepay.sslcommerz.com'
        )

    def _post_with_retry(self, url: str, data: dict, timeout: int = 10) -> Optional[requests.Response]:
        for attempt in range(2):
            try:
                resp = requests.post(url, data=data, timeout=timeout)
                if resp.status_code < 500:
                    return resp
            except requests.RequestException as e:
                if attempt == 1:
                    logger.warning(f"[SSLCommerz] Request failed on attempt {attempt + 1}: {e.__class__.__name__}")
        return None

    def _get_with_retry(self, url: str, params: dict, timeout: int = 10) -> Optional[requests.Response]:
        for attempt in range(2):
            try:
                resp = requests.get(url, params=params, timeout=timeout)
                if resp.status_code < 500:
                    return resp
            except requests.RequestException as e:
                if attempt == 1:
                    logger.warning(f"[SSLCommerz] Validation GET failed on attempt {attempt + 1}: {e.__class__.__name__}")
        return None

    def create_checkout(self, payment: Any, return_urls: Dict[str, str]) -> Dict[str, str]:
        endpoint = f"{self.base_url}/gwprocess/v4/api.php"
        total_amount = f"{payment.amount_minor / 100:.2f}"
        tran_id = str(payment.id)

        post_data = {
            'store_id': self.store_id,
            'store_passwd': self.store_passwd,
            'total_amount': total_amount,
            'currency': payment.currency or 'BDT',
            'tran_id': tran_id,
            'success_url': return_urls.get('success', ''),
            'fail_url': return_urls.get('fail', ''),
            'cancel_url': return_urls.get('cancel', ''),
            'ipn_url': return_urls.get('ipn', ''),
            'cus_name': getattr(payment.user.profile, 'display_name', '') or 'Student',
            'cus_email': payment.user.email,
            'cus_add1': 'Dhaka',
            'cus_city': 'Dhaka',
            'cus_country': 'Bangladesh',
            'cus_phone': '01700000000',
            'shipping_method': 'NO',
            'product_name': payment.plan.name_en,
            'product_category': 'Digital Education Pass',
            'product_profile': 'non-physical-goods',
        }

        resp = self._post_with_retry(endpoint, post_data)
        if not resp or resp.status_code != 200:
            raise RuntimeError("SSLCommerz checkout initiation failed: connection timeout or invalid status.")

        try:
            result = resp.json()
        except ValueError:
            raise RuntimeError("SSLCommerz returned non-JSON response during checkout initiation.")

        if result.get('status') == 'SUCCESS' and result.get('GatewayPageURL'):
            return {
                'redirect_url': result['GatewayPageURL'],
                'provider_ref': result.get('sessionkey', tran_id),
            }
        else:
            failed_reason = result.get('failedreason', 'Unknown SSLCommerz error')
            raise RuntimeError(f"SSLCommerz checkout rejected: {failed_reason}")

    def verify_notification(
        self,
        request_data: Dict[str, Any],
        headers: Optional[Dict[str, str]] = None
    ) -> ProviderNotificationResult:
        val_id = request_data.get('val_id')
        tran_id = request_data.get('tran_id', '')

        if not val_id:
            return ProviderNotificationResult(
                provider_event_id=f"sslcz_invalid_{tran_id}",
                status_to=PAYMENT_STATUS_FAILED,
                amount_minor=0,
                currency='BDT',
                payload_hash='',
                redacted_summary={'error': 'Missing val_id'},
                provider_ref=tran_id,
                is_valid=False,
                error_message='Missing val_id in notification',
            )

        # Call validation API per official SSLCommerz V4 doc
        val_url = f"{self.base_url}/validator/api/validationserverAPI.php"
        val_params = {
            'val_id': val_id,
            'store_id': self.store_id,
            'store_passwd': self.store_passwd,
            'v': '1',
            'format': 'json',
        }
        resp = self._get_with_retry(val_url, val_params)
        if not resp or resp.status_code != 200:
            return ProviderNotificationResult(
                provider_event_id=f"sslcz_{val_id}",
                status_to=PAYMENT_STATUS_PENDING,
                amount_minor=0,
                currency='BDT',
                payload_hash='',
                redacted_summary={'error': 'Validation endpoint unreachable'},
                provider_ref=val_id,
                is_valid=False,
                error_message='Validation endpoint unreachable',
            )

        try:
            val_data = resp.json()
        except ValueError:
            val_data = {}

        raw_status = val_data.get('status', '')
        is_valid = raw_status in ('VALID', 'VALIDATED')
        status_to = self.normalize_status(raw_status)

        try:
            amount_float = float(val_data.get('amount', 0))
            amount_minor = int(round(amount_float * 100))
        except (ValueError, TypeError):
            amount_minor = 0

        currency = val_data.get('currency', 'BDT')

        redacted = {
            'provider': 'sslcommerz',
            'val_id': val_id,
            'tran_id': tran_id,
            'bank_tran_id': val_data.get('bank_tran_id', ''),
            'status': raw_status,
            'amount_minor': amount_minor,
            'currency': currency,
        }
        payload_hash = hashlib.sha256(
            json.dumps(redacted, sort_keys=True).encode('utf-8')
        ).hexdigest()

        return ProviderNotificationResult(
            provider_event_id=val_id,
            status_to=status_to,
            amount_minor=amount_minor,
            currency=currency,
            payload_hash=payload_hash,
            redacted_summary=redacted,
            provider_ref=val_id,
            is_valid=is_valid,
        )

    def query_status(self, provider_ref: str) -> Dict[str, Any]:
        query_url = f"{self.base_url}/validator/api/merchantTransIDvalidationAPI.php"
        params = {
            'tran_id': provider_ref,
            'store_id': self.store_id,
            'store_passwd': self.store_passwd,
            'format': 'json',
        }
        resp = self._get_with_retry(query_url, params)
        if resp and resp.status_code == 200:
            try:
                data = resp.json()
                element = data.get('element', [{}])[0] if isinstance(data.get('element'), list) else data
                raw_status = element.get('status', '')
                try:
                    amount_minor = int(round(float(element.get('amount', 0)) * 100))
                except (ValueError, TypeError):
                    amount_minor = 0
                return {
                    'status': self.normalize_status(raw_status),
                    'amount_minor': amount_minor,
                    'currency': element.get('currency', 'BDT'),
                    'provider_ref': element.get('val_id', provider_ref),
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
        s = raw_status.upper()
        if s in ('VALID', 'VALIDATED'):
            return PAYMENT_STATUS_PAID
        elif s in ('FAILED', 'FAILEDTRANSACTION'):
            return PAYMENT_STATUS_FAILED
        elif s in ('CANCELLED', 'CANCEL'):
            return PAYMENT_STATUS_CANCELLED
        return PAYMENT_STATUS_PENDING
