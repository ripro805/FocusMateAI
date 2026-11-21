"""
FocusMate AI - Provider Adapter Base Interface.
All payment providers adhere strictly to this contract.
"""

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any, Dict, Optional


@dataclass
class ProviderNotificationResult:
    provider_event_id: str
    status_to: str
    amount_minor: int
    currency: str
    payload_hash: str
    redacted_summary: Dict[str, Any]
    provider_ref: str
    is_valid: bool
    error_message: str = ''


class BasePaymentProvider(ABC):
    """
    Interface for hosted checkout payment gateways.
    Sandbox and credentials come strictly from environment variables.
    """
    name: str = 'base'

    @abstractmethod
    def create_checkout(
        self,
        payment: Any,
        return_urls: Dict[str, str]
    ) -> Dict[str, str]:
        """
        Initiates hosted checkout session with provider.
        Returns: {'redirect_url': str, 'provider_ref': str}
        """
        pass

    @abstractmethod
    def verify_notification(
        self,
        request_data: Dict[str, Any],
        headers: Optional[Dict[str, str]] = None
    ) -> ProviderNotificationResult:
        """
        Validates IPN/Webhook notification signature and parses result.
        """
        pass

    @abstractmethod
    def query_status(self, provider_ref: str) -> Dict[str, Any]:
        """
        Active query of payment status via provider API.
        Returns: {'status': str, 'amount_minor': int, 'currency': str, 'paid_at': Optional[datetime]}
        """
        pass

    @abstractmethod
    def normalize_status(self, raw_status: str) -> str:
        """
        Maps provider-specific status string to FocusMate Payment status.
        """
        pass
