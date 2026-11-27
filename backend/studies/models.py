import uuid
from django.db import models
from django.conf import settings
from django.core.exceptions import ValidationError

EVENT_TYPE_CHOICES = [
    ('yawn', 'Yawn Detected'),
    ('microsleep', 'Microsleep Event'),
    ('nod_off', 'Nodding Off Drop'),
    ('alert_l1', 'Alert Level 1 Triggered'),
    ('alert_l2', 'Alert Level 2 Triggered'),
    ('alert_l3', 'Alert Level 3 Triggered'),
    ('mode_reading_on', 'Reading Mode Activated'),
    ('mode_reading_off', 'Reading Mode Deactivated'),
    ('break_suggested', 'Break Suggested'),
    ('tab_hidden', 'Browser Tab Hidden'),
    ('tab_visible', 'Browser Tab Visible'),
    # Module 5 Pomodoro event types
    ('pomodoro_start', 'Pomodoro Block Started'),
    ('pomodoro_complete', 'Pomodoro Block Completed'),
    ('break_start', 'Break Started'),
    ('break_end', 'Break Ended'),
    ('break_skipped', 'Break Skipped'),
    # Module 9 Phone Detection event types
    ('phone_start', 'Phone In Use Started'),
    ('phone_end', 'Phone In Use Ended'),
    ('phone_allowed_on', 'Phone Allowed Mode Activated'),
    ('phone_allowed_off', 'Phone Allowed Mode Deactivated'),
    # Module 10 Chrome Companion Extension event types
    ('web_offtask_start', 'Web Offtask Started'),
    ('web_offtask_end', 'Web Offtask Ended'),
    ('web_allowed_on', 'Web Allowed Mode Activated'),
    ('web_allowed_off', 'Web Allowed Mode Deactivated'),
    ('extension_connected', 'Extension Connected'),
    ('extension_disconnected', 'Extension Disconnected'),
]

SENSITIVITY_CHOICES = [
    ('low', 'Low Sensitivity'),
    ('medium', 'Medium Sensitivity'),
    ('high', 'High Sensitivity'),
]

DEVICE_TYPE_CHOICES = [
    ('desktop', 'Desktop / Laptop'),
    ('mobile', 'Mobile Phone'),
    ('tablet', 'Tablet / iPad'),
]


class Subject(models.Model):
    """
    Study subject or course tag (e.g. Physics, Chemistry, Math).
    Users can have up to 30 active/archived subjects.
    """
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='subjects'
    )
    name = models.CharField(max_length=40)
    color = models.CharField(max_length=20, default='#34d399')
    archived = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'name')
        ordering = ['name']

    def __str__(self):
        return f"{self.name} ({self.user.email})"


TASK_PRIORITY_CHOICES = [
    ('low', 'Low'),
    ('medium', 'Medium'),
    ('high', 'High'),
    ('urgent', 'Urgent'),
]

TASK_STATUS_CHOICES = [
    ('todo', 'To Do'),
    ('in_progress', 'In Progress'),
    ('completed', 'Completed'),
]

TASK_CATEGORY_CHOICES = [
    ('study', 'Study'),
    ('assignment', 'Assignment'),
    ('exam_prep', 'Exam Prep'),
    ('reading', 'Reading'),
    ('project', 'Project'),
    ('revision', 'Revision'),
    ('other', 'Other'),
]


class StudyTask(models.Model):
    """
    Module 13: Smart Task Planner parent task linked to an optional Subject.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='tasks'
    )
    student_profile = models.ForeignKey(
        'accounts.StudentProfile',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='tasks'
    )
    subject = models.ForeignKey(
        Subject,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tasks'
    )
    title = models.CharField(max_length=160)
    description = models.TextField(blank=True, default='')
    priority = models.CharField(max_length=12, choices=TASK_PRIORITY_CHOICES, default='medium')
    category = models.CharField(max_length=30, choices=TASK_CATEGORY_CHOICES, default='study')
    status = models.CharField(max_length=20, choices=TASK_STATUS_CHOICES, default='todo')
    due_date = models.DateField(null=True, blank=True)
    deadline = models.DateTimeField(null=True, blank=True)
    estimated_minutes = models.PositiveIntegerField(default=30)
    actual_focused_seconds = models.PositiveIntegerField(default=0)
    completed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'status']),
            models.Index(fields=['user', 'due_date']),
            models.Index(fields=['user', 'priority']),
        ]

    def __str__(self):
        return f"{self.title} [{self.status}] ({self.user.email})"

    def recalculate_focused_seconds(self):
        total = 0
        for sess in self.sessions.all():
            focus_part = (sess.focused_seconds or 0) + (sess.reading_seconds or 0)
            total += focus_part if focus_part > 0 else (sess.duration_seconds or 0)
        self.actual_focused_seconds = total
        self.save(update_fields=['actual_focused_seconds', 'updated_at'])
        return total


class Subtask(models.Model):
    """
    Module 13: Subtask under a parent StudyTask.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    task = models.ForeignKey(
        StudyTask,
        on_delete=models.CASCADE,
        related_name='subtasks'
    )
    title = models.CharField(max_length=160)
    is_completed = models.BooleanField(default=False)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order', 'created_at']

    def __str__(self):
        return f"{self.title} ({'Done' if self.is_completed else 'Pending'})"


class TaskChecklistItem(models.Model):
    """
    Module 13: Interactive checklist item under a parent StudyTask.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    task = models.ForeignKey(
        StudyTask,
        on_delete=models.CASCADE,
        related_name='checklist_items'
    )
    text = models.CharField(max_length=200)
    is_completed = models.BooleanField(default=False)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order', 'created_at']

    def __str__(self):
        return f"{self.text} ({'Checked' if self.is_completed else 'Unchecked'})"


class StudySession(models.Model):
    """
    Complete telemetry record of a study session.
    Only aggregated statistical metrics and event offsets are stored.
    Never stores images, video, audio, or face mesh coordinates.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    client_id = models.UUIDField(
        help_text="Client-generated UUID for idempotent synchronization"
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='sessions'
    )
    student_profile = models.ForeignKey(
        'accounts.StudentProfile',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='sessions'
    )
    subject = models.ForeignKey(
        Subject,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='sessions'
    )
    task = models.ForeignKey(
        StudyTask,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='sessions'
    )

    started_at = models.DateTimeField()
    ended_at = models.DateTimeField()
    duration_seconds = models.PositiveIntegerField()

    # Time split across attention states
    focused_seconds = models.PositiveIntegerField(default=0)
    distracted_seconds = models.PositiveIntegerField(default=0)
    drowsy_seconds = models.PositiveIntegerField(default=0)
    reading_seconds = models.PositiveIntegerField(default=0)
    away_seconds = models.PositiveIntegerField(default=0)

    # Computed server-side: (focused_seconds + reading_seconds) / duration_seconds * 100
    focus_score = models.FloatField(default=0.0)
    longest_focus_streak_seconds = models.PositiveIntegerField(default=0)

    # Physical fatigue & alertness counters
    blink_count = models.PositiveIntegerField(default=0)
    yawn_count = models.PositiveIntegerField(default=0)
    microsleep_count = models.PositiveIntegerField(default=0)
    avg_perclos = models.FloatField(default=0.0)
    max_perclos = models.FloatField(default=0.0)

    # Alert counters
    alerts_level1 = models.PositiveIntegerField(default=0)
    alerts_level2 = models.PositiveIntegerField(default=0)
    alerts_level3 = models.PositiveIntegerField(default=0)

    # Engine settings active during this session
    sensitivity = models.CharField(max_length=10, choices=SENSITIVITY_CHOICES, default='medium')
    gentle_mode = models.BooleanField(default=False)
    calibrated = models.BooleanField(default=False)
    device_type = models.CharField(max_length=20, choices=DEVICE_TYPE_CHOICES, default='desktop')
    app_version = models.CharField(max_length=20, default='3.0.0')

    # Module 5 Pomodoro integration fields
    pomodoro_run_id = models.UUIDField(null=True, blank=True, help_text="Links blocks into a single Pomodoro run")
    pomodoro_index = models.PositiveIntegerField(null=True, blank=True, help_text="1-based block index")
    planned_seconds = models.PositiveIntegerField(null=True, blank=True, help_text="Planned duration (300 to 10800 seconds)")
    ended_early = models.BooleanField(default=False, help_text="Whether block ended prematurely")
    breaks_taken = models.PositiveSmallIntegerField(default=0, help_text="Breaks taken in this run prior to block")

    # Module 9 Phone Detection fields (all nullable - old clients still work)
    phone_seconds = models.PositiveIntegerField(null=True, blank=True, help_text='Total seconds phone was detected in use')
    phone_count = models.PositiveIntegerField(null=True, blank=True, help_text='Number of phone in-use episodes')
    phone_detection_active_seconds = models.PositiveIntegerField(null=True, blank=True, help_text='Total active time phone detector was running')
    phone_frames_checked = models.PositiveIntegerField(null=True, blank=True, help_text='Number of frames evaluated by phone detector')
    phone_visible_idle_seconds = models.PositiveIntegerField(null=True, blank=True, help_text='Total seconds phone was seen lying idle on desk')
    phone_allowed_seconds = models.PositiveIntegerField(null=True, blank=True, help_text='Total seconds phone was marked as allowed')
    phone_model_version = models.CharField(max_length=24, null=True, blank=True, help_text='Detector model version used')

    # Module 10 Chrome Companion Extension fields (all nullable - old clients still work)
    web_tracking_active_seconds = models.PositiveIntegerField(null=True, blank=True, help_text='Total seconds extension tracking was active')
    web_study_seconds = models.PositiveIntegerField(null=True, blank=True, help_text='Total seconds on study websites')
    web_mixed_seconds = models.PositiveIntegerField(null=True, blank=True, help_text='Total seconds on mixed websites')
    web_offtask_seconds = models.PositiveIntegerField(null=True, blank=True, help_text='Total seconds on offtask websites')
    web_neutral_seconds = models.PositiveIntegerField(null=True, blank=True, help_text='Total seconds on neutral websites')
    web_outside_seconds = models.PositiveIntegerField(null=True, blank=True, help_text='Total seconds outside browser windows')
    web_hidden_distraction_seconds = models.PositiveIntegerField(null=True, blank=True, help_text='Off-task seconds while camera perceived user as attentive/reading')
    web_allowed_seconds = models.PositiveIntegerField(null=True, blank=True, help_text='Total seconds spent on temporarily allowed sites')
    web_tab_switches = models.PositiveIntegerField(null=True, blank=True, help_text='Total number of tab switches during session')
    web_offtask_episodes = models.PositiveIntegerField(null=True, blank=True, help_text='Number of discrete offtask browsing episodes')
    web_nudges_shown = models.PositiveIntegerField(null=True, blank=True, help_text='Total nudges/notifications displayed by extension')
    web_nudges_dismissed = models.PositiveIntegerField(null=True, blank=True, help_text='Nudges dismissed or continued by user')
    web_counted_as_distracted = models.BooleanField(null=True, blank=True, help_text='Whether user opted to count offtask web browsing as distraction')
    extension_version = models.CharField(max_length=16, null=True, blank=True, help_text='Version of FocusMate Companion extension')

    # Rolling 10-second bucket timeline: 'F'=focused, 'R'=reading, 'D'=distracted, 'Z'=drowsy, 'A'=away
    timeline = models.TextField(blank=True, default='')
    notes = models.CharField(max_length=500, blank=True, default='')

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'client_id')
        indexes = [
            models.Index(fields=['user', 'started_at']),
            models.Index(fields=['user', 'subject']),
        ]
        ordering = ['-started_at']

    def __str__(self):
        return f"Session {self.id} ({self.user.email}) - {self.focus_score}% Focus ({self.duration_seconds}s)"


class SessionEvent(models.Model):
    """
    Discrete occurrences during a study session (yawn, microsleep, alert, reading mode toggle).
    Capped at 500 events per session.
    """
    session = models.ForeignKey(
        StudySession,
        on_delete=models.CASCADE,
        related_name='events'
    )
    type = models.CharField(max_length=30, choices=EVENT_TYPE_CHOICES)
    offset_seconds = models.PositiveIntegerField(
        help_text="Seconds elapsed from session start when event occurred"
    )
    payload = models.JSONField(
        null=True,
        blank=True,
        default=dict,
        help_text="Optional lightweight metadata (max 1 KB)"
    )

    class Meta:
        ordering = ['offset_seconds']

    def __str__(self):
        return f"{self.type} at +{self.offset_seconds}s"
