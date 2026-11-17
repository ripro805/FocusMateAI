"""
FocusMate AI - Coach DRF Serializers
"""

from rest_framework import serializers
from .models import CoachConsent, CoachReport


class CoachConsentSerializer(serializers.ModelSerializer):
    is_active = serializers.BooleanField(read_only=True)

    class Meta:
        model = CoachConsent
        fields = ['consent_version', 'consented_at', 'revoked_at', 'is_active']
        read_only_fields = ['consent_version', 'consented_at', 'revoked_at', 'is_active']


class CoachConsentActionSerializer(serializers.Serializer):
    accept = serializers.BooleanField(required=True)


class CoachReportSerializer(serializers.ModelSerializer):
    degraded = serializers.SerializerMethodField()

    class Meta:
        model = CoachReport
        fields = [
            'id',
            'kind',
            'period_key',
            'output',
            'source',
            'model_name',
            'feedback',
            'created_at',
            'degraded',
        ]
        read_only_fields = ['id', 'kind', 'period_key', 'output', 'source', 'model_name', 'created_at', 'degraded']

    def get_degraded(self, obj):
        return obj.source != 'llm'


class CoachFeedbackSerializer(serializers.Serializer):
    value = serializers.ChoiceField(choices=[1, -1], required=True)


class AskCoachSerializer(serializers.Serializer):
    question = serializers.CharField(max_length=300, required=True, trim_whitespace=True)
    language = serializers.ChoiceField(choices=['bn', 'en'], required=False, default='bn')


class WeeklyPlanRequestSerializer(serializers.Serializer):
    week = serializers.CharField(max_length=20, required=False, default=None)
