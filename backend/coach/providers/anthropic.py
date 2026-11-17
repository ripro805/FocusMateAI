"""
FocusMate AI - Anthropic Provider Adapter
Lazy-imports the 'anthropic' package. Server-side only.
"""

import os
from .base import BaseProvider, ProviderResult


class AnthropicProvider(BaseProvider):
    def __init__(self, api_key: str = None, model: str = None):
        try:
            import anthropic
        except ImportError as e:
            raise ImportError(
                "The 'anthropic' package is required to use AnthropicProvider. "
                "Install it with: pip install anthropic"
            ) from e

        self.api_key = api_key or os.environ.get('ANTHROPIC_API_KEY')
        if not self.api_key:
            raise ValueError("ANTHROPIC_API_KEY environment variable is not set.")

        self.model = model or os.environ.get('LLM_MODEL', 'claude-3-5-sonnet-latest')
        self.client = anthropic.Anthropic(api_key=self.api_key)

    def generate(
        self,
        system_prompt: str,
        user_payload: str,
        schema: dict,
        max_tokens: int = 600,
        timeout: int = 20,
    ) -> ProviderResult:
        # Request Claude with JSON instructions
        message = self.client.messages.create(
            model=self.model,
            max_tokens=max_tokens,
            temperature=0.2,
            system=system_prompt,
            messages=[
                {"role": "user", "content": user_payload}
            ],
            timeout=timeout,
        )

        text_content = ""
        for block in message.content:
            if hasattr(block, 'text'):
                text_content += block.text

        input_tokens = getattr(message.usage, 'input_tokens', 0) if hasattr(message, 'usage') else 0
        output_tokens = getattr(message.usage, 'output_tokens', 0) if hasattr(message, 'usage') else 0

        return ProviderResult(
            text=text_content.strip(),
            input_tokens=input_tokens,
            output_tokens=output_tokens,
        )
