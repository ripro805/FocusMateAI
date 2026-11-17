import uuid
from django.db import models
from django.conf import settings
from studies.models import StudySession

SOURCE_TYPE_CHOICES = [
    ('SESSION', 'Study Session Base XP'),
    ('POMODORO_BLOCK', 'Pomodoro Completed Block Bonus'),
    ('DAILY_GOAL', 'Daily Goal Met Bonus'),
    ('STREAK_DAY', 'Streak Day Bonus'),
    ('QUEST', 'Daily Quest Completed'),
    ('BADGE', 'Achievement Badge Earned'),
]


class XPLedger(models.Model):
    """
    Append-only ledger of experience points awarded to a student.
    Ensures absolute idempotency through unique constraints on (user, source_type, source_key).
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='xp_ledger'
    )
    source_type = models.CharField(max_length=20, choices=SOURCE_TYPE_CHOICES)
    source_key = models.CharField(
        max_length=120,
        help_text="Idempotency key (e.g. session UUID, date string, or badge code)"
    )
    amount = models.PositiveIntegerField(default=0)
    awarded_for_date = models.DateField(
        help_text="Local user date for which this XP was earned (used for daily cap calculation)"
    )
    capped = models.BooleanField(
        default=False,
        help_text="True if this award was truncated by the 1000 XP daily session cap"
    )
    meta = models.JSONField(
        default=dict,
        blank=True,
        help_text="Diagnostic context (e.g. quality multiplier, streak length)"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'source_type', 'source_key')
        indexes = [
            models.Index(fields=['user', 'awarded_for_date']),
            models.Index(fields=['user', 'source_type']),
            models.Index(fields=['user', '-created_at']),
        ]
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.email} +{self.amount} XP [{self.source_type}] ({self.awarded_for_date})"


class UserBadge(models.Model):
    """
    Earned achievements / badges for a student.
    Evaluated deterministically from session history and awarded at most once.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='badges'
    )
    code = models.CharField(max_length=50, help_text="Badge identifier code (e.g. DEEP_FOCUS)")
    awarded_at = models.DateTimeField(auto_now_add=True)
    session = models.ForeignKey(
        StudySession,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='badges_awarded',
        help_text="The session that triggered this badge, if applicable"
    )

    class Meta:
        unique_together = ('user', 'code')
        indexes = [
            models.Index(fields=['user', '-awarded_at']),
        ]
        ordering = ['-awarded_at']

    def __str__(self):
        return f"{self.user.email} earned {self.code}"


class GamificationStats(models.Model):
    """
    Cached aggregate statistics for high-performance dashboard reads.
    Can be completely recomputed at any time from session history and XPLedger.
    """
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='gamification_stats'
    )
    total_xp = models.PositiveIntegerField(default=0)
    level = models.PositiveIntegerField(default=1)
    current_streak = models.PositiveIntegerField(default=0)
    longest_streak = models.PositiveIntegerField(default=0)
    freezes_available = models.PositiveSmallIntegerField(
        default=0,
        help_text="Available streak freezes (max 2 held)"
    )
    last_qualifying_date = models.DateField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Gamification stats"

    def __str__(self):
        return f"{self.user.email} - Level {self.level} ({self.total_xp} XP, {self.current_streak}d streak)"
