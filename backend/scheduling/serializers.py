from rest_framework import serializers
from .models import CalendarConnection, ScheduledBlock


class CalendarConnectionSerializer(serializers.ModelSerializer):
    """
    Safe serializer for CalendarConnection.
    STRICTLY omits encrypted_access_token and encrypted_refresh_token.
    """
    class Meta:
        model = CalendarConnection
        fields = [
            'id',
            'provider',
            'account_email',
            'status',
            'scopes',
            'last_synced_at',
            'last_sync_error',
            'created_at',
            'updated_at',
        ]
        read_only_fields = fields


class ScheduledBlockSerializer(serializers.ModelSerializer):
    subject_name = serializers.CharField(source='subject.name', read_only=True, default=None)
    subject_color = serializers.CharField(source='subject.color', read_only=True, default=None)
    task_title = serializers.CharField(source='task.title', read_only=True, default=None)

    class Meta:
        model = ScheduledBlock
        fields = [
            'id',
            'task',
            'task_title',
            'subject',
            'subject_name',
            'subject_color',
            'title',
            'description',
            'start_at',
            'end_at',
            'timezone_name',
            'source',
            'status',
            'ai_reason',
            'manually_modified',
            'external_provider',
            'external_event_id',
            'sync_status',
            'sync_error',
            'has_conflict',
            'conflict_summary',
            'last_synced_at',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'external_provider',
            'external_event_id',
            'sync_status',
            'sync_error',
            'has_conflict',
            'conflict_summary',
            'last_synced_at',
            'created_at',
            'updated_at',
        ]

    def validate(self, attrs):
        start = attrs.get('start_at', getattr(self.instance, 'start_at', None))
        end = attrs.get('end_at', getattr(self.instance, 'end_at', None))
        if start and end and end <= start:
            raise serializers.ValidationError({'end_at': 'end_at must be after start_at.'})

        request = self.context.get('request')
        user = getattr(request, 'user', None)
        subject = attrs.get('subject')
        if subject and user and subject.user_id != user.id:
            raise serializers.ValidationError({'subject': 'Subject does not belong to current user.'})
        task = attrs.get('task')
        if task and user and task.user_id != user.id:
            raise serializers.ValidationError({'task': 'Task does not belong to current user.'})
        return attrs

    def create(self, validated_data):
        from accounts.profile_context import resolve_active_student_profile
        request = self.context['request']
        validated_data['user'] = request.user
        active_sp = resolve_active_student_profile(request)
        if active_sp:
            validated_data['student_profile'] = active_sp
        if not validated_data.get('source'):
            validated_data['source'] = 'manual'
        return super().create(validated_data)

    def update(self, instance, validated_data):
        if any(k in validated_data for k in ('start_at', 'end_at', 'title', 'description')):
            validated_data['manually_modified'] = True
        return super().update(instance, validated_data)
