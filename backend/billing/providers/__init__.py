from .base import BasePaymentProvider, ProviderNotificationResult
from .mock import MockPaymentProvider
from .sslcommerz import SSLCommerzProvider
from .bkash import BkashProvider
from .stripe import StripeProvider

__all__ = [
    'BasePaymentProvider',
    'ProviderNotificationResult',
    'MockPaymentProvider',
    'SSLCommerzProvider',
    'BkashProvider',
    'StripeProvider',
    'get_provider',
]


def get_provider(name: str) -> BasePaymentProvider:
    providers = {
        'mock': MockPaymentProvider,
        'sslcommerz': SSLCommerzProvider,
        'bkash': BkashProvider,
        'stripe': StripeProvider,
    }
    provider_cls = providers.get(name.lower())
    if not provider_cls:
        raise ValueError(f"Unknown or unsupported billing provider: {name}")
    return provider_cls()
