import uuid
from django.db import models
from django.conf import settings
from django.utils import timezone
from studies.models import Subject, StudyTask
from .crypto import encrypt_token, decrypt_token


CALENDAR_PROVIDERS = [
    ('google', 'Google Calendar'),
    ('outlook', 'Outlook / Microsoft Calendar'),
]

CONNECTION_STATUS_CHOICES = [
    ('connected', 'Connected'),
    ('expired', 'Token Expired'),
    ('revoked', 'Revoked / Reconnect Required'),
    ('disconnected', 'Disconnected'),
]

BLOCK_SOURCE_CHOICES = [
    ('ai_smart_schedule', 'AI Smart Schedule'),
    ('coach_weekly_plan', 'AI Coach Weekly Plan'),
    ('manual', 'Manual'),
    ('ics_import', 'iCalendar (.ics) Import'),
    ('external_calendar', 'External Calendar'),
]

BLOCK_STATUS_CHOICES = [
    ('proposed', 'Proposed (Pending Approval)'),
    ('confirmed', 'Confirmed'),
    ('completed', 'Completed'),
    ('cancelled', 'Cancelled'),
]

SYNC_STATUS_CHOICES = [
    ('not_synced', 'Not Synced'),
    ('pending', 'Pending Sync'),
    ('synced', 'Synced'),
    ('conflict', 'Conflict Detected'),
    ('error', 'Sync Error'),
    ('deleted_remotely', 'Deleted on External Calendar'),
]


class CalendarConnection(models.Model):
    """
    Stores server-side encrypted OAuth2 tokens for external calendar providers.
    Never exposes refresh or access tokens to frontend serializers.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='calendar_connections'
    )
    provider = models.CharField(max_length=20, choices=CALENDAR_PROVIDERS)
    account_email = models.EmailField(blank=True, default='')
    status = models.CharField(max_length=20, choices=CONNECTION_STATUS_CHOICES, default='connected')
    encrypted_access_token = models.TextField(blank=True, default='')
    encrypted_refresh_token = models.TextField(blank=True, default='')
    token_expires_at = models.DateTimeField(null=True, blank=True)
    scopes = models.CharField(max_length=500, blank=True, default='')
    last_synced_at = models.DateTimeField(null=True, blank=True)
    last_sync_error = models.CharField(max_length=300, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('user', 'provider')
        ordering = ['provider']

    def set_tokens(self, access_token, refresh_token=None, expires_in_seconds=3600):
        self.encrypted_access_token = encrypt_token(access_token)
        if refresh_token:
            self.encrypted_refresh_token = encrypt_token(refresh_token)
        if expires_in_seconds:
            self.token_expires_at = timezone.now() + timezone.timedelta(seconds=int(expires_in_seconds))
        self.status = 'connected'
        self.last_sync_error = ''

    def get_access_token(self):
        return decrypt_token(self.encrypted_access_token)

    def get_refresh_token(self):
        return decrypt_token(self.encrypted_refresh_token)

    def is_token_expired(self):
        if not self.token_expires_at:
            return False
        return timezone.now() >= (self.token_expires_at - timezone.timedelta(seconds=60))

    def __str__(self):
        return f"{self.user.email} -> {self.provider} ({self.status})"


class OAuthState(models.Model):
    """
    Short-lived CSRF state token for OAuth 2.0 authorization callbacks.
    """
    state = models.CharField(max_length=128, unique=True, db_index=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    provider = models.CharField(max_length=20, choices=CALENDAR_PROVIDERS)
    redirect_uri = models.CharField(max_length=500, blank=True, default='')
    expires_at = models.DateTimeField()
    used_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def is_valid(self):
        return self.used_at is None and timezone.now() < self.expires_at


class ScheduledBlock(models.Model):
    """
    A scheduled study block (AI-generated, Coach Weekly Plan, manual, or .ics imported)
    with external calendar synchronization metadata and conflict tracking.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='scheduled_blocks'
    )
    student_profile = models.ForeignKey(
        'accounts.StudentProfile',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='scheduled_blocks'
    )
    task = models.ForeignKey(
        StudyTask,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='scheduled_blocks'
    )
    subject = models.ForeignKey(
        Subject,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='scheduled_blocks'
    )
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default='')
    start_at = models.DateTimeField(db_index=True)
    end_at = models.DateTimeField()
    timezone_name = models.CharField(max_length=64, default='Asia/Dhaka')
    source = models.CharField(max_length=30, choices=BLOCK_SOURCE_CHOICES, default='ai_smart_schedule')
    status = models.CharField(max_length=20, choices=BLOCK_STATUS_CHOICES, default='proposed')
    ai_reason = models.CharField(max_length=400, blank=True, default='')
    manually_modified = models.BooleanField(default=False)

    # External Calendar Sync fields
    external_provider = models.CharField(max_length=20, blank=True, default='')
    external_event_id = models.CharField(max_length=255, blank=True, default='', db_index=True)
    external_etag = models.CharField(max_length=255, blank=True, default='')
    sync_status = models.CharField(max_length=25, choices=SYNC_STATUS_CHOICES, default='not_synced')
    sync_error = models.CharField(max_length=300, blank=True, default='')
    has_conflict = models.BooleanField(default=False)
    conflict_summary = models.CharField(max_length=300, blank=True, default='')
    last_synced_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['start_at']
        indexes = [
            models.Index(fields=['user', 'start_at']),
            models.Index(fields=['user', 'external_event_id']),
        ]

    def __str__(self):
        return f"{self.title} ({self.start_at.isoformat()}) [{self.status}]"
