from rest_framework import serializers
from .models import AppConfig, ClientError, Feedback, DetectionFeedback


class AppConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = AppConfig
        fields = [
            'maintenance_mode',
            'phone_detection_enabled',
            'extension_enabled',
            'min_extension_version',
            'coach_enabled',
            'social_enabled',
            'signup_enabled',
            'min_app_version',
            'payments_enabled',
            'premium_enabled',
            'trial_days',
            'referral_reward_days',
            'paywall_upsell_cooldown_days',
            'announcement',
            'updated_at',
        ]
        read_only_fields = fields


class ClientErrorSerializer(serializers.Serializer):
    fingerprint = serializers.CharField(max_length=64)
    message = serializers.CharField(max_length=500)
    component_stack = serializers.CharField(required=False, allow_blank=True, default='')
    app_version = serializers.CharField(max_length=20, default='1.0.0')


class FeedbackSerializer(serializers.ModelSerializer):
    class Meta:
        model = Feedback
        fields = ['id', 'category', 'message', 'app_version', 'created_at']
        read_only_fields = ['id', 'created_at']

    def validate_message(self, value):
        cleaned = value.strip()
        if len(cleaned) < 5:
            raise serializers.ValidationError("Feedback message must be at least 5 characters.")
        if len(cleaned) > 4000:
            raise serializers.ValidationError("Feedback message exceeds 4000 characters limit.")
        return cleaned


class DetectionFeedbackSerializer(serializers.ModelSerializer):
    class Meta:
        model = DetectionFeedback
        fields = [
            'id',
            'alert_type',
            'alert_level',
            'alert_kind',
            'verdict',
            'sensitivity',
            'reading_mode',
            'ear_value',
            'mar_value',
            'perclos_value',
            'detector_model_version',
            'cadence_hz',
            'inference_ms_bucket',
            'phone_conf',
            'phone_box_area_pct',
            'phone_box_motion',
            'what_was_it',
            'nudge_kind',
            'offtask_seconds_bucket',
            'web_verdict',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def validate_verdict(self, value):
        allowed = {'correct', 'false_alarm', 'too_late', 'missed'}
        if value not in allowed:
            raise serializers.ValidationError(f"Verdict must be one of: {', '.join(sorted(allowed))}")
        return value
