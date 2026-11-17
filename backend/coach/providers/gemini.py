"""
FocusMate AI - Google Gemini Provider Adapter
Lazy-imports 'google.genai' or 'google.generativeai'. Server-side only.
"""

import os
from .base import BaseProvider, ProviderResult


class GeminiProvider(BaseProvider):
    def __init__(self, api_key: str = None, model: str = None):
        self.api_key = api_key or os.environ.get('GEMINI_API_KEY')
        if not self.api_key:
            raise ValueError("GEMINI_API_KEY environment variable is not set.")

        self.model_name = model or os.environ.get('LLM_MODEL', 'gemini-1.5-flash')
        self._init_client()

    def _init_client(self):
        try:
            # Modern google-genai package
            from google import genai
            self.client = genai.Client(api_key=self.api_key)
            self._use_new_sdk = True
        except ImportError:
            try:
                # Legacy google-generativeai package fallback
                import google.generativeai as genai_legacy
                genai_legacy.configure(api_key=self.api_key)
                self.client = genai_legacy.GenerativeModel(
                    model_name=self.model_name,
                )
                self._use_new_sdk = False
            except ImportError as e:
                raise ImportError(
                    "Either 'google-genai' or 'google-generativeai' package is required. "
                    "Install with: pip install google-genai"
                ) from e

    def generate(
        self,
        system_prompt: str,
        user_payload: str,
        schema: dict,
        max_tokens: int = 600,
        timeout: int = 20,
    ) -> ProviderResult:
        full_prompt = f"{system_prompt}\n\n{user_payload}"

        if self._use_new_sdk:
            response = self.client.models.generate_content(
                model=self.model_name,
                contents=full_prompt,
                config={
                    'response_mime_type': 'application/json',
                    'max_output_tokens': max_tokens,
                    'temperature': 0.2,
                },
            )
            text = response.text or ""
            input_tokens = getattr(response.usage_metadata, 'prompt_token_count', 0) if hasattr(response, 'usage_metadata') else 0
            output_tokens = getattr(response.usage_metadata, 'candidates_token_count', 0) if hasattr(response, 'usage_metadata') else 0
        else:
            response = self.client.generate_content(
                full_prompt,
                generation_config={
                    'response_mime_type': 'application/json',
                    'max_output_tokens': max_tokens,
                    'temperature': 0.2,
                },
            )
            text = response.text or ""
            input_tokens = getattr(response.usage_metadata, 'prompt_token_count', 0) if hasattr(response, 'usage_metadata') else 0
            output_tokens = getattr(response.usage_metadata, 'candidates_token_count', 0) if hasattr(response, 'usage_metadata') else 0

        return ProviderResult(
            text=text.strip(),
            input_tokens=input_tokens,
            output_tokens=output_tokens,
        )
