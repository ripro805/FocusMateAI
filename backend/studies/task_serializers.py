from django.utils import timezone
from rest_framework import serializers
from .models import StudyTask, Subtask, TaskChecklistItem, StudySession


class SubtaskSerializer(serializers.ModelSerializer):
    class Meta:
        model = Subtask
        fields = ['id', 'task', 'title', 'is_completed', 'order', 'created_at', 'updated_at']
        read_only_fields = ['id', 'task', 'created_at', 'updated_at']

    def validate_title(self, value):
        val = value.strip()
        if not val:
            raise serializers.ValidationError("Subtask title cannot be empty.")
        return val


class TaskChecklistItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = TaskChecklistItem
        fields = ['id', 'task', 'text', 'is_completed', 'order', 'created_at', 'updated_at']
        read_only_fields = ['id', 'task', 'created_at', 'updated_at']

    def validate_text(self, value):
        val = value.strip()
        if not val:
            raise serializers.ValidationError("Checklist item text cannot be empty.")
        return val


class LinkedSessionSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = StudySession
        fields = [
            'id',
            'started_at',
            'ended_at',
            'duration_seconds',
            'focused_seconds',
            'reading_seconds',
            'focus_score',
        ]


def compute_progress(items):
    """
    Safe progress calculator preventing division by zero or invalid percentages.
    """
    total = len(items)
    if total == 0:
        return {'total': 0, 'completed': 0, 'percentage': 0}
    completed = sum(1 for item in items if item.is_completed)
    percentage = min(100, max(0, round((completed / total) * 100)))
    return {'total': total, 'completed': completed, 'percentage': percentage}


def is_task_overdue(task, now=None, today=None):
    if task.status == 'completed':
        return False
    now = now or timezone.now()
    today = today or timezone.localdate()
    if task.deadline:
        return task.deadline < now
    if task.due_date:
        return task.due_date < today
    return False


class StudyTaskSerializer(serializers.ModelSerializer):
    subtasks = SubtaskSerializer(many=True, read_only=True)
    checklist_items = TaskChecklistItemSerializer(many=True, read_only=True)
    linked_sessions = serializers.SerializerMethodField()
    subject_name = serializers.CharField(source='subject.name', read_only=True, default=None)
    subject_color = serializers.CharField(source='subject.color', read_only=True, default=None)
    subtask_progress = serializers.SerializerMethodField()
    checklist_progress = serializers.SerializerMethodField()
    is_overdue = serializers.SerializerMethodField()
    actual_focused_minutes = serializers.SerializerMethodField()
    time_progress_percentage = serializers.SerializerMethodField()

    class Meta:
        model = StudyTask
        fields = [
            'id',
            'subject',
            'subject_name',
            'subject_color',
            'title',
            'description',
            'priority',
            'category',
            'status',
            'due_date',
            'deadline',
            'estimated_minutes',
            'actual_focused_seconds',
            'actual_focused_minutes',
            'time_progress_percentage',
            'is_overdue',
            'subtask_progress',
            'checklist_progress',
            'subtasks',
            'checklist_items',
            'linked_sessions',
            'completed_at',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'actual_focused_seconds',
            'completed_at',
            'created_at',
            'updated_at',
        ]

    def get_subtask_progress(self, obj):
        return compute_progress(list(obj.subtasks.all()))

    def get_checklist_progress(self, obj):
        return compute_progress(list(obj.checklist_items.all()))

    def get_is_overdue(self, obj):
        return is_task_overdue(obj)

    def get_actual_focused_minutes(self, obj):
        return round((obj.actual_focused_seconds or 0) / 60.0, 1)

    def get_time_progress_percentage(self, obj):
        est_secs = (obj.estimated_minutes or 0) * 60
        if est_secs <= 0:
            return 0
        pct = round(((obj.actual_focused_seconds or 0) / est_secs) * 100)
        return min(100, max(0, pct))

    def get_linked_sessions(self, obj):
        sessions = obj.sessions.all()[:10]
        return LinkedSessionSummarySerializer(sessions, many=True).data

    def validate_title(self, value):
        val = value.strip()
        if not val:
            raise serializers.ValidationError("Task title cannot be empty.")
        return val

    def validate_estimated_minutes(self, value):
        if value < 1 or value > 1440:
            raise serializers.ValidationError("Estimated minutes must be between 1 and 1440.")
        return value

    def validate_subject(self, value):
        request = self.context.get('request')
        if value and request and value.user_id != request.user.id:
            raise serializers.ValidationError("Selected subject does not belong to the current user.")
        return value

    def create(self, validated_data):
        from accounts.profile_context import resolve_active_student_profile
        request = self.context['request']
        validated_data['user'] = request.user
        active_sp = resolve_active_student_profile(request)
        if active_sp:
            validated_data['student_profile'] = active_sp
        if validated_data.get('status') == 'completed':
            validated_data['completed_at'] = timezone.now()
        return super().create(validated_data)

    def update(self, instance, validated_data):
        new_status = validated_data.get('status', instance.status)
        if new_status == 'completed' and instance.status != 'completed':
            validated_data['completed_at'] = timezone.now()
        elif new_status != 'completed' and instance.status == 'completed':
            validated_data['completed_at'] = None
        return super().update(instance, validated_data)
