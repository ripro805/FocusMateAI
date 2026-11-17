"""
FocusMate AI - Coach App Data Models
Stores explicit user consent, validated reports, token ledger, and daily usage quotas.
Never stores raw LLM prompts, questions, or biometric information.
"""

import uuid
from django.db import models
from django.conf import settings
from .constants import PROMPT_VERSION, CURRENT_CONSENT_VERSION


class CoachConsent(models.Model):
    """
    Explicit user consent record for Coach features.
    Coach is OFF by default. Requires active consent matching CURRENT_CONSENT_VERSION.
    """
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='coach_consent'
    )
    consent_version = models.PositiveIntegerField(default=CURRENT_CONSENT_VERSION)
    consented_at = models.DateTimeField(auto_now_add=True)
    revoked_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        verbose_name = 'Coach Consent'
        verbose_name_plural = 'Coach Consents'

    @property
    def is_active(self):
        return bool(self.consented_at and not self.revoked_at and self.consent_version >= CURRENT_CONSENT_VERSION)

    def revoke(self):
        from django.utils import timezone
        self.revoked_at = timezone.now()
        self.save(update_fields=['revoked_at'])

    def grant(self, version=CURRENT_CONSENT_VERSION):
        from django.utils import timezone
        self.consent_version = version
        self.consented_at = timezone.now()
        self.revoked_at = None
        self.save(update_fields=['consent_version', 'consented_at', 'revoked_at'])

    def __str__(self):
        status = "Active" if self.is_active else "Revoked/Outdated"
        return f"Consent for {self.user.email} (v{self.consent_version}: {status})"


class CoachReport(models.Model):
    """
    Cache and storage for validated Coach reports (Weekly Plan, Session Debrief, Ask).
    Stores ONLY validated, deanonymized outputs and metrics.
    Retained for 90 days, then purged via management command.
    """
    KIND_CHOICES = [
        ('weekly_plan', 'Weekly Plan'),
        ('debrief', 'Session Debrief'),
        ('ask', 'Ask Coach'),
    ]

    SOURCE_CHOICES = [
        ('llm', 'LLM Generated'),
        ('fallback', 'Rule-Based Fallback'),
        ('crisis_template', 'Crisis Template'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='coach_reports'
    )
    kind = models.CharField(max_length=20, choices=KIND_CHOICES)
    period_key = models.CharField(max_length=100, db_index=True)  # e.g. "2026-W46" or session UUID
    input_hash = models.CharField(max_length=64, db_index=True)   # sha256 of context JSON
    prompt_version = models.CharField(max_length=20, default=PROMPT_VERSION)
    output = models.JSONField()                                   # Validated structured JSON
    source = models.CharField(max_length=20, choices=SOURCE_CHOICES, default='llm')
    model_name = models.CharField(max_length=100, blank=True, default='')
    input_tokens = models.PositiveIntegerField(default=0)
    output_tokens = models.PositiveIntegerField(default=0)
    latency_ms = models.PositiveIntegerField(default=0)
    feedback = models.SmallIntegerField(null=True, blank=True)    # 1 (up) or -1 (down)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            # Cache key: identical context, kind, and prompt_version never generates twice
            models.UniqueConstraint(
                fields=['user', 'kind', 'period_key', 'input_hash', 'prompt_version'],
                name='unique_coach_report_cache'
            )
        ]

    def __str__(self):
        return f"{self.kind} ({self.source}) for {self.user.email} on {self.period_key}"


class CoachUsage(models.Model):
    """
    Tracks daily Coach generation counts per user and kind for quota enforcement.
    Updated atomically using F() expressions.
    """
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='coach_usages'
    )
    date = models.DateField(db_index=True)
    kind = models.CharField(max_length=20)
    count = models.PositiveIntegerField(default=0)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['user', 'date', 'kind'], name='unique_user_daily_coach_usage')
        ]

    def __str__(self):
        return f"{self.user.email} - {self.date} - {self.kind}: {self.count}"


class CoachGlobalUsage(models.Model):
    """
    Tracks aggregate token consumption across all users for the global daily budget.
    """
    date = models.DateField(unique=True, db_index=True)
    tokens = models.PositiveIntegerField(default=0)

    def __str__(self):
        return f"Global Coach Usage for {self.date}: {self.tokens} tokens"
