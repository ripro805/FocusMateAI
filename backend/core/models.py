import uuid
from django.db import models
from django.conf import settings


class AppConfig(models.Model):
    """
    Singleton model for remote app configuration and kill-switches.
    Cached for 5 minutes; allows operations team to toggle features or declare maintenance.
    """
    maintenance_mode = models.BooleanField(default=False)
    phone_detection_enabled = models.BooleanField(default=True)
    extension_enabled = models.BooleanField(default=True)
    min_extension_version = models.CharField(max_length=20, default='0.0.0')
    coach_enabled = models.BooleanField(default=True)
    social_enabled = models.BooleanField(default=True)
    signup_enabled = models.BooleanField(default=True)
    min_app_version = models.CharField(max_length=20, default='1.0.0')
    payments_enabled = models.BooleanField(default=True)
    premium_enabled = models.BooleanField(default=True)
    trial_days = models.PositiveIntegerField(default=14)
    referral_reward_days = models.PositiveIntegerField(default=7)
    paywall_upsell_cooldown_days = models.PositiveIntegerField(default=7)
    announcement = models.JSONField(
        default=dict,
        blank=True,
        help_text="Optional banner announcement dict with keys: id, message_en, message_bn, type, dismissible"
    )
    updated_at = models.DateTimeField(auto_now=True)

    @classmethod
    def get_solo(cls):
        obj, _ = cls.objects.get_or_create(id=1)
        return obj

    def save(self, *args, **kwargs):
        self.id = 1
        super().save(*args, **kwargs)

    def __str__(self):
        return f"AppConfig (Maintenance: {self.maintenance_mode}, Coach: {self.coach_enabled})"


class ClientError(models.Model):
    """
    Deduplicated client error reports grouped by fingerprint.
    Retention: 30 days. No PII stored.
    """
    fingerprint = models.CharField(max_length=64, db_index=True)
    message = models.CharField(max_length=500)
    component_stack = models.TextField(blank=True, default='')
    app_version = models.CharField(max_length=20, default='1.0.0')
    ua_family = models.CharField(max_length=100, default='')
    count = models.PositiveIntegerField(default=1)
    first_seen_at = models.DateTimeField(auto_now_add=True)
    last_seen_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-last_seen_at']

    def __str__(self):
        return f"[{self.count}x] {self.message[:60]} ({self.fingerprint[:8]})"


class Feedback(models.Model):
    """
    General in-app student feedback (bugs, praise, suggestions).
    """
    CATEGORY_CHOICES = [
        ('bug', 'Bug Report'),
        ('feature', 'Feature Request'),
        ('praise', 'Praise'),
        ('other', 'Other'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='feedbacks'
    )
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES, default='other')
    message = models.TextField()
    app_version = models.CharField(max_length=20, default='1.0.0')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Feedback ({self.category}) at {self.created_at.strftime('%Y-%m-%d %H:%M')}"


class DetectionFeedback(models.Model):
    """
    Accuracy feedback on detection alerts ("Was this alert wrong?").
    CRITICAL PRIVACY RULE: Numerical metrics and categorical labels ONLY.
    Never stores video, images, landmarks, or audio.
    Retention: 180 days.
    """
    VERDICT_CHOICES = [
        ('correct', 'Correct Alert'),
        ('false_alarm', 'False Alarm'),
        ('too_late', 'Too Late'),
        ('missed', 'Missed Event'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user_hash = models.CharField(max_length=64, blank=True, default='', db_index=True)
    alert_type = models.CharField(max_length=50)
    alert_level = models.PositiveSmallIntegerField(default=1)
    verdict = models.CharField(max_length=20, choices=VERDICT_CHOICES)
    sensitivity = models.CharField(max_length=20, default='medium')
    reading_mode = models.BooleanField(default=False)
    alert_kind = models.CharField(max_length=20, choices=[('face', 'Face Alert'), ('phone', 'Phone Alert'), ('web_nudge', 'Web Nudge Alert')], default='face')
    nudge_kind = models.CharField(max_length=30, null=True, blank=True)
    offtask_seconds_bucket = models.CharField(max_length=20, null=True, blank=True)
    web_verdict = models.CharField(max_length=30, null=True, blank=True)
    detector_model_version = models.CharField(max_length=24, null=True, blank=True)
    cadence_hz = models.FloatField(null=True, blank=True)
    inference_ms_bucket = models.CharField(max_length=20, null=True, blank=True)
    phone_conf = models.FloatField(null=True, blank=True)
    phone_box_area_pct = models.FloatField(null=True, blank=True)
    phone_box_motion = models.FloatField(null=True, blank=True)
    what_was_it = models.CharField(max_length=40, null=True, blank=True, choices=[
        ('not_a_phone', 'Not a Phone / False Positive'),
        ('phone_idle_on_desk', 'Phone Idle On Desk'),
        ('phone_for_study', 'Used Phone for Study'),
        ('other', 'Other'),
    ])
    ear_value = models.FloatField(null=True, blank=True)
    mar_value = models.FloatField(null=True, blank=True)
    perclos_value = models.FloatField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"DetectionFeedback {self.alert_type}:{self.verdict} ({self.created_at.strftime('%Y-%m-%d')})"
