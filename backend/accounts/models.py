import json
import uuid
from django.db import models
from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.conf import settings
from django.core.exceptions import ValidationError
from django.db.models.signals import post_save
from django.db.models.functions import Lower
from django.dispatch import receiver
from django.utils import timezone

# Allowed keys for profile settings JSON
ALLOWED_SETTINGS_KEYS = {
    'sensitivity',
    'gentleMode',
    'soundEnabled',
    'volume',
    'voiceAlerts',
    'vibration',
    'language',
    'readingMode',
    'privacyMode',
    # Module 5 Pomodoro & Gamification settings
    'pomodoroPreset',
    'pomodoroCustom',
    'pomodoroAutoStartBreaks',
    'pomodoroAutoStartFocus',
    'pomodoroBreakChime',
    'keepScreenAwake',
    'eyeExerciseTips',
    'questsEnabled',
    'showStreakOnHeader',
    'shareCardIncludeName',
    # Module 13 Smart Task Planner reminder settings
    'taskRemindersEnabled',
    'taskReminderHoursBefore',
    # Module 14 Calendar auto-sync preference
    'calendarAutoSync',
    # Module 16 Custom Theme preference
    'theme',
}


def validate_settings_json(value):
    if not isinstance(value, dict):
        raise ValidationError("Settings must be a JSON object.")
    
    # Check max size: 8 KB
    raw_str = json.dumps(value)
    if len(raw_str.encode('utf-8')) > 8192:
        raise ValidationError("Settings payload exceeds maximum limit of 8 KB.")
    
    # Validate known keys
    unknown_keys = set(value.keys()) - ALLOWED_SETTINGS_KEYS
    if unknown_keys:
        raise ValidationError(f"Unknown settings keys: {', '.join(sorted(unknown_keys))}")


def validate_calibration_data(value):
    if not isinstance(value, dict):
        raise ValidationError("Calibration data must be a JSON object.")
    
    # Check max size: 4 KB
    raw_str = json.dumps(value)
    if len(raw_str.encode('utf-8')) > 4096:
        raise ValidationError("Calibration payload exceeds maximum limit of 4 KB.")


class UserManager(BaseUserManager):
    """
    Custom user manager where email is the unique identifier for authentication.
    """
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("The Email field must be set.")
        email = self.normalize_email(email).lower()
        user = self.model(email=email, **extra_fields)
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('is_active', True)

        if extra_fields.get('is_staff') is not True:
            raise ValueError('Superuser must have is_staff=True.')
        if extra_fields.get('is_superuser') is not True:
            raise ValueError('Superuser must have is_superuser=True.')

        return self.create_user(email, password, **extra_fields)


class User(AbstractUser):
    """
    Custom User model with unique email and no username field.
    Module 8 extensions: email verification and age confirmation.
    """
    username = None
    email = models.EmailField(unique=True, verbose_name="email address")
    email_verified_at = models.DateTimeField(null=True, blank=True)
    age_confirmed_at = models.DateTimeField(null=True, blank=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []

    objects = UserManager()

    class Meta:
        constraints = [
            models.UniqueConstraint(Lower('email'), name='unique_lower_email'),
        ]

    @property
    def is_email_verified(self):
        return self.email_verified_at is not None

    @property
    def is_age_confirmed(self):
        return self.age_confirmed_at is not None

    def __str__(self):
        return self.email


class Profile(models.Model):
    """
    User study preferences, language, goal, and client settings.
    """
    LANGUAGE_CHOICES = [
        ('bn', 'Bengali'),
        ('en', 'English'),
    ]

    PLAN_CHOICES = [
        ('free', 'Free'),
        ('premium', 'Premium'),
    ]

    ROLE_CHOICES = [
        ('student', 'Student'),
        ('parent', 'Parent'),
    ]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='profile'
    )
    display_name = models.CharField(max_length=100, blank=True, default='')
    language = models.CharField(max_length=10, choices=LANGUAGE_CHOICES, default='bn')
    coach_language = models.CharField(max_length=10, choices=LANGUAGE_CHOICES, default='bn')
    plan = models.CharField(max_length=20, choices=PLAN_CHOICES, default='free')
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='student')
    timezone = models.CharField(max_length=50, default='Asia/Dhaka')
    daily_goal_minutes = models.PositiveIntegerField(default=120)
    settings = models.JSONField(
        default=dict,
        blank=True,
        validators=[validate_settings_json]
    )
    active_student_profile = models.ForeignKey(
        'StudentProfile',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='active_for_accounts'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.coach_language:
            self.coach_language = self.language or 'bn'
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Profile for {self.user.email} ({self.display_name or 'No Name'})"


class StudentProfile(models.Model):
    """
    Module 17: Independent student profile under an authorized account (student or parent).
    Isolates study sessions, tasks, schedules, streaks, achievements, and preferences.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='student_profiles'
    )
    display_name = models.CharField(max_length=100)
    avatar = models.CharField(max_length=32, default='🎓')
    is_default = models.BooleanField(default=False)
    daily_goal_minutes = models.PositiveIntegerField(default=120)
    timezone = models.CharField(max_length=50, default='Asia/Dhaka')
    language = models.CharField(max_length=10, choices=Profile.LANGUAGE_CHOICES, default='bn')
    settings = models.JSONField(
        default=dict,
        blank=True,
        validators=[validate_settings_json]
    )
    parent_can_view = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-is_default', 'created_at']

    def __str__(self):
        return f"{self.display_name} ({self.owner.email})"


class CalibrationProfile(models.Model):
    """
    Holds user's personalized face, eye, and posture baseline thresholds.
    Never stores images or landmarks — only aggregate floating-point baselines.
    """
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='calibration'
    )
    data = models.JSONField(
        default=dict,
        blank=True,
        validators=[validate_calibration_data]
    )
    version = models.PositiveIntegerField(default=1)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        is_cal = self.data.get('isCalibrated', False) if isinstance(self.data, dict) else False
        return f"Calibration v{self.version} for {self.user.email} (Calibrated: {is_cal})"


class DeviceSession(models.Model):
    """
    Tracks active devices/sessions for a user with rotating refresh token JTI.
    Allows students to view logged-in devices and revoke suspicious sessions.
    Never stores plain IP addresses; uses truncated sha256 hash for privacy.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='device_sessions'
    )
    session_family_id = models.CharField(max_length=64, db_index=True)
    refresh_token_jti = models.CharField(max_length=64, db_index=True)
    ua_family = models.CharField(max_length=100, default='FocusMate Web App')
    ip_hash = models.CharField(max_length=32, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    last_used_at = models.DateTimeField(auto_now=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['-last_used_at']

    def __str__(self):
        return f"DeviceSession {self.id} ({self.ua_family}) for {self.user.email}"


@receiver(post_save, sender=User)
def create_user_profile_and_calibration(sender, instance, created, **kwargs):
    """
    Automatically create empty Profile and CalibrationProfile for newly registered users.
    """
    if created:
        Profile.objects.get_or_create(user=instance)
        CalibrationProfile.objects.get_or_create(user=instance)
