from rest_framework import serializers
from .models import XPLedger, UserBadge, GamificationStats


class XPLedgerSerializer(serializers.ModelSerializer):
    class Meta:
        model = XPLedger
        fields = [
            'id',
            'source_type',
            'source_key',
            'amount',
            'awarded_for_date',
            'capped',
            'meta',
            'created_at',
        ]


class UserBadgeSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserBadge
        fields = ['id', 'code', 'awarded_at', 'session']


class GamificationStatsSerializer(serializers.ModelSerializer):
    class Meta:
        model = GamificationStats
        fields = [
            'total_xp',
            'level',
            'current_streak',
            'longest_streak',
            'freezes_available',
            'last_qualifying_date',
            'updated_at',
        ]
