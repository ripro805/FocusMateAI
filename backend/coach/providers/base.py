"""
FocusMate AI - Coach Provider Base Interface
"""

from dataclasses import dataclass
from abc import ABC, abstractmethod


@dataclass
class ProviderResult:
    text: str
    input_tokens: int
    output_tokens: int


class BaseProvider(ABC):
    """
    Abstract adapter for third-party LLM providers.
    """
    @abstractmethod
    def generate(
        self,
        system_prompt: str,
        user_payload: str,
        schema: dict,
        max_tokens: int = 600,
        timeout: int = 20,
    ) -> ProviderResult:
        """
        Executes a prompt call against the provider and returns structured text with token counts.
        """
        pass
