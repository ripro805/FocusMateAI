import math
import json
from datetime import timedelta
from django.utils import timezone
from rest_framework import serializers
from .models import Subject, StudyTask, StudySession, SessionEvent, EVENT_TYPE_CHOICES


class SubjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = Subject
        fields = ['id', 'name', 'color', 'archived', 'created_at']
        read_only_fields = ['id', 'created_at']

    def validate_name(self, value):
        name = value.strip()
        if not name:
            raise serializers.ValidationError("Subject name cannot be empty.")
        if len(name) > 40:
            raise serializers.ValidationError("Subject name cannot exceed 40 characters.")
        
        user = self.context['request'].user
        # Check uniqueness per user (exclude current subject if updating)
        query = Subject.objects.filter(user=user, name__iexact=name)
        if self.instance:
            query = query.exclude(id=self.instance.id)
        if query.exists():
            raise serializers.ValidationError(f"A subject named '{name}' already exists.")
        return name

    def create(self, validated_data):
        user = self.context['request'].user
        if Subject.objects.filter(user=user).count() >= 30:
            raise serializers.ValidationError("Maximum limit of 30 subjects reached.")
        validated_data['user'] = user
        return super().create(validated_data)


class SessionEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = SessionEvent
        fields = ['id', 'type', 'offset_seconds', 'payload']
        read_only_fields = ['id']

    def validate_payload(self, value):
        if value:
            raw = json.dumps(value)
            if len(raw.encode('utf-8')) > 1024:
                raise serializers.ValidationError("Event payload exceeds maximum limit of 1 KB.")
        return value


class StudySessionDetailSerializer(serializers.ModelSerializer):
    events = SessionEventSerializer(many=True, read_only=True)
    subject_name = serializers.CharField(source='subject.name', read_only=True)
    subject_color = serializers.CharField(source='subject.color', read_only=True)
    task_title = serializers.CharField(source='task.title', read_only=True, default=None)

    class Meta:
        model = StudySession
        fields = [
            'id',
            'client_id',
            'subject',
            'subject_name',
            'subject_color',
            'task',
            'task_title',
            'started_at',
            'ended_at',
            'duration_seconds',
            'focused_seconds',
            'distracted_seconds',
            'drowsy_seconds',
            'reading_seconds',
            'away_seconds',
            'focus_score',
            'longest_focus_streak_seconds',
            'blink_count',
            'yawn_count',
            'microsleep_count',
            'avg_perclos',
            'max_perclos',
            'alerts_level1',
            'alerts_level2',
            'alerts_level3',
            'sensitivity',
            'gentle_mode',
            'calibrated',
            'device_type',
            'app_version',
            'pomodoro_run_id',
            'pomodoro_index',
            'planned_seconds',
            'ended_early',
            'breaks_taken',
            'phone_seconds',
            'phone_count',
            'phone_detection_active_seconds',
            'phone_frames_checked',
            'phone_visible_idle_seconds',
            'phone_allowed_seconds',
            'phone_model_version',
            'web_tracking_active_seconds',
            'web_study_seconds',
            'web_mixed_seconds',
            'web_offtask_seconds',
            'web_neutral_seconds',
            'web_outside_seconds',
            'web_hidden_distraction_seconds',
            'web_allowed_seconds',
            'web_tab_switches',
            'web_offtask_episodes',
            'web_nudges_shown',
            'web_nudges_dismissed',
            'web_counted_as_distracted',
            'extension_version',
            'timeline',
            'notes',
            'events',
            'created_at',
        ]
        read_only_fields = ['id', 'focus_score', 'created_at']


class StudySessionListSerializer(serializers.ModelSerializer):
    subject_name = serializers.CharField(source='subject.name', read_only=True)
    subject_color = serializers.CharField(source='subject.color', read_only=True)

    class Meta:
        model = StudySession
        fields = [
            'id',
            'client_id',
            'subject',
            'subject_name',
            'subject_color',
            'started_at',
            'ended_at',
            'duration_seconds',
            'focused_seconds',
            'reading_seconds',
            'distracted_seconds',
            'drowsy_seconds',
            'away_seconds',
            'focus_score',
            'longest_focus_streak_seconds',
            'blink_count',
            'yawn_count',
            'microsleep_count',
            'pomodoro_run_id',
            'pomodoro_index',
            'planned_seconds',
            'ended_early',
            'breaks_taken',
            'phone_seconds',
            'phone_count',
            'phone_detection_active_seconds',
            'phone_frames_checked',
            'phone_visible_idle_seconds',
            'phone_allowed_seconds',
            'phone_model_version',
            'web_tracking_active_seconds',
            'web_study_seconds',
            'web_mixed_seconds',
            'web_offtask_seconds',
            'web_neutral_seconds',
            'web_outside_seconds',
            'web_hidden_distraction_seconds',
            'web_allowed_seconds',
            'web_tab_switches',
            'web_offtask_episodes',
            'web_nudges_shown',
            'web_nudges_dismissed',
            'web_counted_as_distracted',
            'extension_version',
            'timeline',
            'notes',
            'created_at',
        ]
        read_only_fields = ['id', 'focus_score', 'created_at']


class StudySessionCreateSerializer(serializers.ModelSerializer):
    events = SessionEventSerializer(many=True, required=False, default=list)

    class Meta:
        model = StudySession
        fields = [
            'id',
            'client_id',
            'subject',
            'task',
            'started_at',
            'ended_at',
            'duration_seconds',
            'focused_seconds',
            'distracted_seconds',
            'drowsy_seconds',
            'reading_seconds',
            'away_seconds',
            'focus_score',
            'longest_focus_streak_seconds',
            'blink_count',
            'yawn_count',
            'microsleep_count',
            'avg_perclos',
            'max_perclos',
            'alerts_level1',
            'alerts_level2',
            'alerts_level3',
            'sensitivity',
            'gentle_mode',
            'calibrated',
            'device_type',
            'app_version',
            'pomodoro_run_id',
            'pomodoro_index',
            'planned_seconds',
            'ended_early',
            'breaks_taken',
            'phone_seconds',
            'phone_count',
            'phone_detection_active_seconds',
            'phone_frames_checked',
            'phone_visible_idle_seconds',
            'phone_allowed_seconds',
            'phone_model_version',
            'web_tracking_active_seconds',
            'web_study_seconds',
            'web_mixed_seconds',
            'web_offtask_seconds',
            'web_neutral_seconds',
            'web_outside_seconds',
            'web_hidden_distraction_seconds',
            'web_allowed_seconds',
            'web_tab_switches',
            'web_offtask_episodes',
            'web_nudges_shown',
            'web_nudges_dismissed',
            'web_counted_as_distracted',
            'extension_version',
            'timeline',
            'notes',
            'events',
        ]
        read_only_fields = ['id', 'focus_score']

    def validate(self, attrs):
        # Strict privacy guard: reject domain names, URLs, or browsing content
        disallowed_fields = {'domain', 'domains', 'url', 'urls', 'history', 'title', 'titles', 'favicon', 'favicons', 'sites', 'browsing_history'}
        incoming_keys = set(self.initial_data.keys()) if hasattr(self, 'initial_data') and self.initial_data else set()
        leaked_keys = incoming_keys.intersection(disallowed_fields)
        if leaked_keys:
            field_name = sorted(list(leaked_keys))[0]
            raise serializers.ValidationError({
                field_name: f"Field '{field_name}' is forbidden. FocusMate backend never receives domain names, URLs, or browsing content."
            })

        started_at = attrs.get('started_at')
        ended_at = attrs.get('ended_at')
        duration = attrs.get('duration_seconds')

        now = timezone.now()
        five_minutes_ahead = now + timedelta(minutes=5)

        # 1. Timeline integrity
        if ended_at <= started_at:
            raise serializers.ValidationError({
                'ended_at': "Session end time must be after start time."
            })

        if started_at > five_minutes_ahead or ended_at > five_minutes_ahead:
            raise serializers.ValidationError({
                'started_at': "Session timestamps cannot be in the future by more than 5 minutes."
            })

        # 2. Duration limits
        if duration < 30:
            raise serializers.ValidationError({
                'duration_seconds': "Session duration must be at least 30 seconds."
            })
        if duration > 43200: # 12 hours
            raise serializers.ValidationError({
                'duration_seconds': "Session duration cannot exceed 12 hours (43,200 seconds)."
            })

        # 3. Sum of states must match duration within 5% or 10 seconds
        focused = attrs.get('focused_seconds', 0)
        reading = attrs.get('reading_seconds', 0)
        distracted = attrs.get('distracted_seconds', 0)
        drowsy = attrs.get('drowsy_seconds', 0)
        away = attrs.get('away_seconds', 0)

        sum_states = focused + reading + distracted + drowsy + away
        delta = abs(sum_states - duration)
        allowed_tolerance = max(10, duration * 0.05)

        if delta > allowed_tolerance:
            raise serializers.ValidationError({
                'duration_seconds': (
                    f"Sum of state times ({sum_states}s) does not match total duration ({duration}s). "
                    f"Discrepancy ({delta:.1f}s) exceeds allowable tolerance of {allowed_tolerance:.1f}s."
                )
            })

        # 4. Timeline string validation
        timeline = attrs.get('timeline', '')
        if timeline:
            allowed_chars = set('FRDZA')
            invalid_chars = set(timeline) - allowed_chars
            if invalid_chars:
                raise serializers.ValidationError({
                    'timeline': f"Timeline contains invalid characters: {', '.join(sorted(invalid_chars))}. Only F, R, D, Z, A allowed."
                })

            expected_len = math.ceil(duration / 10.0)
            if abs(len(timeline) - expected_len) > 2:
                raise serializers.ValidationError({
                    'timeline': f"Timeline length ({len(timeline)}) must match expected 10-second buckets ({expected_len}) within ±2."
                })

        # 5. Cap events
        events = attrs.get('events', [])
        if len(events) > 500:
            raise serializers.ValidationError({
                'events': "A session cannot contain more than 500 recorded events."
            })

        # 6. Pomodoro fields validation
        planned = attrs.get('planned_seconds')
        if planned is not None:
            if planned < 300 or planned > 10800:
                raise serializers.ValidationError({
                    'planned_seconds': "Planned focus duration must be between 300s (5m) and 10800s (3h)."
                })

        p_idx = attrs.get('pomodoro_index')
        if p_idx is not None:
            if p_idx < 1 or p_idx > 50:
                raise serializers.ValidationError({
                    'pomodoro_index': "Pomodoro block index must be between 1 and 50."
                })

        # 7. Phone field validation (optional fields)
        phone_secs = attrs.get('phone_seconds')
        distracted_secs = attrs.get('distracted_seconds', 0)
        phone_count = attrs.get('phone_count')
        phone_det_active = attrs.get('phone_detection_active_seconds')
        phone_idle = attrs.get('phone_visible_idle_seconds')
        phone_allowed = attrs.get('phone_allowed_seconds')

        if phone_secs is not None:
            if phone_secs > duration:
                raise serializers.ValidationError({
                    'phone_seconds': "Phone seconds cannot exceed session duration."
                })
            if phone_secs > distracted_secs + 10:
                raise serializers.ValidationError({
                    'phone_seconds': "phone_seconds cannot exceed distracted_seconds by more than 10 seconds."
                })
        if phone_count is not None and phone_count > 200:
            raise serializers.ValidationError({
                'phone_count': "Phone count cannot exceed 200."
            })
        if phone_det_active is not None:
            if phone_det_active > duration:
                raise serializers.ValidationError({
                    'phone_detection_active_seconds': "phone_detection_active_seconds cannot exceed session duration."
                })
            if phone_secs is not None and phone_secs > 0 and phone_det_active < phone_secs:
                raise serializers.ValidationError({
                    'phone_detection_active_seconds': "phone_detection_active_seconds must be at least phone_seconds."
                })
        if phone_idle is not None and phone_idle > duration + 10:
            raise serializers.ValidationError({
                'phone_visible_idle_seconds': "phone_visible_idle_seconds cannot exceed session duration."
            })
        if phone_allowed is not None and phone_allowed > duration + 10:
            raise serializers.ValidationError({
                'phone_allowed_seconds': "phone_allowed_seconds cannot exceed session duration."
            })

        # 8. Web field validation (optional fields)
        web_active = attrs.get('web_tracking_active_seconds')
        web_study = attrs.get('web_study_seconds')
        web_mixed = attrs.get('web_mixed_seconds')
        web_offtask = attrs.get('web_offtask_seconds')
        web_neutral = attrs.get('web_neutral_seconds')
        web_outside = attrs.get('web_outside_seconds')
        web_hidden = attrs.get('web_hidden_distraction_seconds')
        web_allowed = attrs.get('web_allowed_seconds')
        web_tab_switches = attrs.get('web_tab_switches')
        web_episodes = attrs.get('web_offtask_episodes')
        web_nudges_shown = attrs.get('web_nudges_shown')
        web_nudges_dismissed = attrs.get('web_nudges_dismissed')
        web_counted_distracted = attrs.get('web_counted_as_distracted')

        web_seconds_fields = [
            ('web_tracking_active_seconds', web_active),
            ('web_study_seconds', web_study),
            ('web_mixed_seconds', web_mixed),
            ('web_offtask_seconds', web_offtask),
            ('web_neutral_seconds', web_neutral),
            ('web_outside_seconds', web_outside),
            ('web_hidden_distraction_seconds', web_hidden),
            ('web_allowed_seconds', web_allowed),
        ]
        for fname, val in web_seconds_fields:
            if val is not None and val > duration + allowed_tolerance:
                raise serializers.ValidationError({
                    fname: f"{fname} cannot exceed session duration."
                })

        if web_active is not None:
            if web_active > duration:
                raise serializers.ValidationError({
                    'web_tracking_active_seconds': "web_tracking_active_seconds cannot exceed session duration."
                })
            # Check sum of category seconds if provided
            categories = [web_study, web_mixed, web_offtask, web_neutral, web_outside]
            if any(c is not None for c in categories):
                cat_sum = sum(c or 0 for c in categories)
                cat_tol = max(10, web_active * 0.05)
                if abs(cat_sum - web_active) > cat_tol:
                    raise serializers.ValidationError({
                        'web_tracking_active_seconds': f"Sum of web category seconds ({cat_sum}s) does not match web_tracking_active_seconds ({web_active}s) within tolerance ({cat_tol:.1f}s)."
                    })

        if web_offtask is not None:
            if web_offtask > 0 and (web_active is None or web_active < web_offtask):
                raise serializers.ValidationError({
                    'web_offtask_seconds': "web_tracking_active_seconds must be at least web_offtask_seconds."
                })
            if web_hidden is not None and web_hidden > web_offtask:
                raise serializers.ValidationError({
                    'web_hidden_distraction_seconds': "web_hidden_distraction_seconds cannot exceed web_offtask_seconds."
                })
            if web_counted_distracted and web_offtask > distracted_secs + 10:
                raise serializers.ValidationError({
                    'web_offtask_seconds': "web_offtask_seconds cannot exceed distracted_seconds by more than 10 seconds when web_counted_as_distracted is true."
                })

        if web_tab_switches is not None and web_tab_switches > 5000:
            raise serializers.ValidationError({
                'web_tab_switches': "web_tab_switches cannot exceed 5000."
            })

        if web_episodes is not None and web_episodes > 500:
            raise serializers.ValidationError({
                'web_offtask_episodes': "web_offtask_episodes cannot exceed 500."
            })

        if web_nudges_shown is not None and web_nudges_shown > 1000:
            raise serializers.ValidationError({
                'web_nudges_shown': "web_nudges_shown cannot exceed 1000."
            })

        if web_nudges_dismissed is not None:
            if web_nudges_dismissed > 1000:
                raise serializers.ValidationError({
                    'web_nudges_dismissed': "web_nudges_dismissed cannot exceed 1000."
                })
            if web_nudges_shown is not None and web_nudges_dismissed > web_nudges_shown:
                raise serializers.ValidationError({
                    'web_nudges_dismissed': "web_nudges_dismissed cannot exceed web_nudges_shown."
                })

        # Subject ownership check
        subject = attrs.get('subject')
        user = self.context['request'].user
        if subject and subject.user_id != user.id:
            raise serializers.ValidationError({
                'subject': "Selected subject does not belong to the current user."
            })

        # Task ownership check & auto-subject association
        task = attrs.get('task')
        if task:
            if task.user_id != user.id:
                raise serializers.ValidationError({
                    'task': "Selected task does not belong to the current user."
                })
            if not subject and task.subject_id:
                attrs['subject'] = task.subject

        return attrs

    def create(self, validated_data):
        events_data = validated_data.pop('events', [])
        user = self.context['request'].user
        duration = validated_data['duration_seconds']

        # Server-side recomputation of focus score (reading counts as focused)
        focused = validated_data.get('focused_seconds', 0)
        reading = validated_data.get('reading_seconds', 0)
        focus_score = round(((focused + reading) / duration) * 100.0, 1) if duration > 0 else 0.0
        validated_data['focus_score'] = min(100.0, max(0.0, focus_score))
        validated_data['user'] = user

        # Server-side recomputation of ended_early
        planned = validated_data.get('planned_seconds')
        if planned is not None:
            validated_data['ended_early'] = bool(duration < (planned - 20))

        # Idempotent creation: check if client_id already exists for user
        client_id = validated_data['client_id']
        existing = StudySession.objects.filter(user=user, client_id=client_id).first()
        if existing:
            self.instance = existing
            self.is_duplicate = True
            return existing

        self.is_duplicate = False
        from accounts.profile_context import resolve_active_student_profile
        request = self.context.get('request')
        if request:
            active_sp = resolve_active_student_profile(request)
            if active_sp:
                validated_data['student_profile'] = active_sp
        session = StudySession.objects.create(**validated_data)

        if session.task:
            session.task.recalculate_focused_seconds()

        # Bulk create nested events
        if events_data:
            events_to_create = [
                SessionEvent(
                    session=session,
                    type=ev_data['type'],
                    offset_seconds=ev_data['offset_seconds'],
                    payload=ev_data.get('payload', {})
                )
                for ev_data in events_data
            ]
            SessionEvent.objects.bulk_create(events_to_create)

        return session


class StudySessionUpdateSerializer(serializers.ModelSerializer):
    """
    Only subject and user notes are editable on past sessions.
    """
    class Meta:
        model = StudySession
        fields = ['subject', 'notes']

    def validate_subject(self, value):
        if value and value.user_id != self.context['request'].user.id:
            raise serializers.ValidationError("Subject does not belong to the current user.")
        return value
