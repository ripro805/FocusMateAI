"""
FocusMate AI - Coach Provider Factory
"""

import os
from .base import BaseProvider, ProviderResult
from .mock import MockProvider


def get_provider(provider_name: str = None) -> BaseProvider:
    """
    Factory creating configured LLM provider adapter.
    Defaults to MockProvider in DEBUG or when LLM_PROVIDER is unset or 'mock'.
    """
    name = (provider_name or os.environ.get('LLM_PROVIDER', 'mock')).lower()

    if name == 'anthropic':
        from .anthropic import AnthropicProvider
        return AnthropicProvider()
    elif name == 'gemini':
        from .gemini import GeminiProvider
        return GeminiProvider()
    else:
        return MockProvider()
