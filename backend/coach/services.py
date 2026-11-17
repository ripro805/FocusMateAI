"""
FocusMate AI - Coach Orchestration Service
Handles caching, quota enforcement, global token budgets, provider failover,
and safe execution with complete fallback guarantee.
"""

import os
import json
import time
import random
import logging
from django.utils import timezone
from django.db import transaction
from django.db.models import F

from .constants import (
    PROMPT_VERSION,
    COACH_MAX_TOKENS,
    DEFAULT_COACH_QUOTAS,
    DEFAULT_GLOBAL_DAILY_TOKEN_BUDGET,
    DEFAULT_TIMEOUT_SECONDS,
)
from .models import CoachReport, CoachUsage, CoachGlobalUsage
from .context import compute_context_hash
from .prompts import PROMPTS_BY_KIND
from .schemas import KIND_SCHEMAS
from .validate import validate_coach_output, deanonymize_coach_output, ValidationError
from .safety import check_crisis_prefilter, get_crisis_response
from .fallback import (
    generate_fallback_weekly_plan,
    generate_fallback_debrief,
    generate_fallback_ask,
)
from .providers import get_provider

logger = logging.getLogger('focusmate.coach.service')


class CoachQuotaExceeded(Exception):
    """Raised when user exceeds their daily quota for a coach action."""
    pass


class CoachService:
    def __init__(self, user, provider=None):
        self.user = user
        self.provider = provider or get_provider()

    @staticmethod
    def is_coach_enabled() -> bool:
        """Global kill switch check."""
        val = os.environ.get('COACH_ENABLED', 'true').strip().lower()
        return val not in ('false', '0', 'no', 'off')

    @classmethod
    def is_global_budget_exceeded(cls) -> bool:
        """Checks if today's global token consumption exceeded the budget."""
        budget = int(os.environ.get('COACH_GLOBAL_DAILY_TOKEN_BUDGET', DEFAULT_GLOBAL_DAILY_TOKEN_BUDGET))
        today = timezone.now().date()
        global_usage = CoachGlobalUsage.objects.filter(date=today).first()
        if global_usage and global_usage.tokens >= budget:
            return True
        return False

    def get_remaining_quota(self, kind: str) -> int:
        """Returns remaining daily calls for this user and kind."""
        plan = 'free'
        if hasattr(self.user, 'profile') and self.user.profile.plan:
            plan = self.user.profile.plan
        max_quota = DEFAULT_COACH_QUOTAS.get(plan, DEFAULT_COACH_QUOTAS['free']).get(kind, 10)

        today = timezone.now().date()
        usage = CoachUsage.objects.filter(user=self.user, date=today, kind=kind).first()
        used = usage.count if usage else 0
        return max(0, max_quota - used)

    def _increment_usage(self, kind: str, tokens: int = 0):
        """Atomically increments user daily quota and global tokens."""
        today = timezone.now().date()
        # User usage
        usage, _ = CoachUsage.objects.get_or_create(user=self.user, date=today, kind=kind)
        CoachUsage.objects.filter(id=usage.id).update(count=F('count') + 1)

        # Global token budget
        if tokens > 0:
            global_usage, _ = CoachGlobalUsage.objects.get_or_create(date=today)
            CoachGlobalUsage.objects.filter(id=global_usage.id).update(tokens=F('tokens') + tokens)

    def generate_weekly_plan(self, context: dict, subject_mapping: dict, week_key: str) -> CoachReport:
        """
        Orchestrates weekly plan generation with caching and fallback.
        """
        kind = 'weekly_plan'
        input_hash = compute_context_hash(context)
        known_aliases = set(subject_mapping.keys()) if subject_mapping else set()

        # 1. Cache lookup: identical context costs zero quota and zero tokens
        cached = CoachReport.objects.filter(
            user=self.user,
            kind=kind,
            period_key=week_key,
            input_hash=input_hash,
            prompt_version=PROMPT_VERSION,
        ).first()
        if cached:
            return cached

        # 2. Check kill switch or global budget hard stop
        if not self.is_coach_enabled() or self.is_global_budget_exceeded():
            fallback_data = generate_fallback_weekly_plan(context, subject_mapping)
            deanonymized = deanonymize_coach_output(fallback_data, kind, subject_mapping)
            return CoachReport.objects.create(
                user=self.user,
                kind=kind,
                period_key=week_key,
                input_hash=input_hash,
                prompt_version=PROMPT_VERSION,
                output=deanonymized,
                source='fallback',
                model_name='rule_based_fallback',
            )

        # 3. Check user quota
        if self.get_remaining_quota(kind) <= 0:
            raise CoachQuotaExceeded("Daily weekly plan quota exceeded. Resets at midnight.")

        # 4. Invoke provider with retry
        system_prompt = PROMPTS_BY_KIND[kind]
        user_payload = f"<coach_context>\n{json.dumps(context, indent=2)}\n</coach_context>"
        max_tokens = COACH_MAX_TOKENS[kind]
        schema = KIND_SCHEMAS[kind]

        start_time = time.time()
        result = self._call_provider_with_retry(system_prompt, user_payload, schema, max_tokens)
        latency_ms = int((time.time() - start_time) * 1000)

        # 5. Validate output or trigger fallback
        validated_output = None
        source = 'llm'
        model_name = getattr(self.provider, 'model_name', getattr(self.provider, 'model', 'mock'))

        if result:
            try:
                raw_json = json.loads(result.text)
                validated_output = validate_coach_output(raw_json, kind, known_aliases)
            except Exception as e:
                logger.warning(f"[Coach Validation] Weekly plan validation failed: {e}. Degrading to fallback.")
                validated_output = None

        if not validated_output:
            validated_output = generate_fallback_weekly_plan(context, subject_mapping)
            source = 'fallback'
            model_name = 'rule_based_fallback'

        # 6. Deanonymize aliases
        deanonymized = deanonymize_coach_output(validated_output, kind, subject_mapping)

        # 7. Consume quota if LLM-sourced
        if source == 'llm' and result:
            self._increment_usage(kind, result.input_tokens + result.output_tokens)

        # 8. Store report
        report = CoachReport.objects.create(
            user=self.user,
            kind=kind,
            period_key=week_key,
            input_hash=input_hash,
            prompt_version=PROMPT_VERSION,
            output=deanonymized,
            source=source,
            model_name=model_name,
            input_tokens=result.input_tokens if result else 0,
            output_tokens=result.output_tokens if result else 0,
            latency_ms=latency_ms,
        )
        return report

    def generate_debrief(self, context: dict, subject_mapping: dict, session_id: str, language: str = 'bn') -> CoachReport:
        """
        Orchestrates session debrief generation with caching and fallback.
        """
        kind = 'debrief'
        input_hash = compute_context_hash(context)
        known_aliases = set(subject_mapping.keys()) if subject_mapping else set()

        # 1. Cache lookup
        cached = CoachReport.objects.filter(
            user=self.user,
            kind=kind,
            period_key=str(session_id),
            input_hash=input_hash,
            prompt_version=PROMPT_VERSION,
        ).first()
        if cached:
            return cached

        # 2. Check kill switch or global budget
        if not self.is_coach_enabled() or self.is_global_budget_exceeded():
            fallback_data = generate_fallback_debrief(context, language)
            deanonymized = deanonymize_coach_output(fallback_data, kind, subject_mapping)
            return CoachReport.objects.create(
                user=self.user,
                kind=kind,
                period_key=str(session_id),
                input_hash=input_hash,
                prompt_version=PROMPT_VERSION,
                output=deanonymized,
                source='fallback',
                model_name='rule_based_fallback',
            )

        # 3. Check quota
        if self.get_remaining_quota(kind) <= 0:
            raise CoachQuotaExceeded("Daily debrief quota exceeded. Resets at midnight.")

        # 4. Invoke provider
        system_prompt = PROMPTS_BY_KIND[kind]
        user_payload = f"<session_context>\n{json.dumps(context, indent=2)}\n</session_context>\nLanguage: {language}"
        max_tokens = COACH_MAX_TOKENS[kind]
        schema = KIND_SCHEMAS[kind]

        start_time = time.time()
        result = self._call_provider_with_retry(system_prompt, user_payload, schema, max_tokens)
        latency_ms = int((time.time() - start_time) * 1000)

        validated_output = None
        source = 'llm'
        model_name = getattr(self.provider, 'model_name', getattr(self.provider, 'model', 'mock'))

        if result:
            try:
                raw_json = json.loads(result.text)
                validated_output = validate_coach_output(raw_json, kind, known_aliases)
            except Exception as e:
                logger.warning(f"[Coach Validation] Debrief validation failed: {e}. Degrading to fallback.")
                validated_output = None

        if not validated_output:
            validated_output = generate_fallback_debrief(context, language)
            source = 'fallback'
            model_name = 'rule_based_fallback'

        deanonymized = deanonymize_coach_output(validated_output, kind, subject_mapping)

        if source == 'llm' and result:
            self._increment_usage(kind, result.input_tokens + result.output_tokens)

        report = CoachReport.objects.create(
            user=self.user,
            kind=kind,
            period_key=str(session_id),
            input_hash=input_hash,
            prompt_version=PROMPT_VERSION,
            output=deanonymized,
            source=source,
            model_name=model_name,
            input_tokens=result.input_tokens if result else 0,
            output_tokens=result.output_tokens if result else 0,
            latency_ms=latency_ms,
        )
        return report

    def ask_coach(self, question: str, language: str = 'bn') -> CoachReport:
        """
        Answers a student's study habit question.
        Includes pre-LLM crisis filter, injection hardening, and fallback.
        """
        kind = 'ask'
        sanitized_question = str(question)[:300].strip()

        # 1. Pre-LLM Crisis Filter: runs BEFORE any LLM call
        if check_crisis_prefilter(sanitized_question):
            crisis_data = get_crisis_response(language)
            return CoachReport.objects.create(
                user=self.user,
                kind=kind,
                period_key=f"ask-{int(time.time())}",
                input_hash=compute_context_hash({'q_len': len(sanitized_question)}),
                prompt_version=PROMPT_VERSION,
                output=crisis_data,
                source='crisis_template',
                model_name='crisis_filter',
            )

        # 2. Check kill switch or global budget
        if not self.is_coach_enabled() or self.is_global_budget_exceeded():
            fallback_data = generate_fallback_ask(sanitized_question, language)
            return CoachReport.objects.create(
                user=self.user,
                kind=kind,
                period_key=f"ask-{int(time.time())}",
                input_hash=compute_context_hash({'q': sanitized_question}),
                prompt_version=PROMPT_VERSION,
                output=fallback_data,
                source='fallback',
                model_name='rule_based_fallback',
            )

        # 3. Check quota
        if self.get_remaining_quota(kind) <= 0:
            raise CoachQuotaExceeded("Daily Ask Coach quota exceeded. Resets at midnight.")

        # 4. Invoke provider with prompt-injection delimited tags
        system_prompt = PROMPTS_BY_KIND[kind]
        user_payload = f"<user_question>\n{sanitized_question}\n</user_question>\nLanguage: {language}"
        max_tokens = COACH_MAX_TOKENS[kind]
        schema = KIND_SCHEMAS[kind]

        start_time = time.time()
        result = self._call_provider_with_retry(system_prompt, user_payload, schema, max_tokens)
        latency_ms = int((time.time() - start_time) * 1000)

        validated_output = None
        source = 'llm'
        model_name = getattr(self.provider, 'model_name', getattr(self.provider, 'model', 'mock'))

        if result:
            try:
                raw_json = json.loads(result.text)
                validated_output = validate_coach_output(raw_json, kind)
            except Exception as e:
                logger.warning(f"[Coach Validation] Ask Coach validation failed: {e}. Degrading to fallback.")
                validated_output = None

        if not validated_output:
            validated_output = generate_fallback_ask(sanitized_question, language)
            source = 'fallback'
            model_name = 'rule_based_fallback'

        if source == 'llm' and result:
            self._increment_usage(kind, result.input_tokens + result.output_tokens)

        report = CoachReport.objects.create(
            user=self.user,
            kind=kind,
            period_key=f"ask-{int(time.time())}",
            input_hash=compute_context_hash({'q': sanitized_question}),
            prompt_version=PROMPT_VERSION,
            output=validated_output,
            source=source,
            model_name=model_name,
            input_tokens=result.input_tokens if result else 0,
            output_tokens=result.output_tokens if result else 0,
            latency_ms=latency_ms,
        )
        return report

    def _call_provider_with_retry(self, system_prompt: str, user_payload: str, schema: dict, max_tokens: int):
        """
        Executes provider generate with a single retry on timeout or 5xx with jitter.
        Returns ProviderResult or None on total failure.
        """
        timeout = int(os.environ.get('COACH_TIMEOUT_SECONDS', DEFAULT_TIMEOUT_SECONDS))

        for attempt in range(2):
            try:
                return self.provider.generate(
                    system_prompt=system_prompt,
                    user_payload=user_payload,
                    schema=schema,
                    max_tokens=max_tokens,
                    timeout=timeout,
                )
            except (TimeoutError, RuntimeError, Exception) as err:
                logger.warning(f"[Coach Provider] Attempt {attempt + 1} failed: {err}")
                if attempt == 0:
                    time.sleep(0.5 + random.uniform(0.1, 0.4))  # Jittered retry
                else:
                    return None
        return None
