import json
from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils import timezone
from .models import Profile, CalibrationProfile, DeviceSession, ALLOWED_SETTINGS_KEYS

User = get_user_model()


class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = Profile
        fields = [
            'display_name',
            'language',
            'coach_language',
            'plan',
            'role',
            'timezone',
            'daily_goal_minutes',
            'created_at',
        ]
        read_only_fields = ['created_at', 'plan', 'role']

    def validate_daily_goal_minutes(self, value):
        if value < 10 or value > 1440:
            raise serializers.ValidationError("Daily goal must be between 10 and 1440 minutes (24 hours).")
        return value


class CalibrationProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = CalibrationProfile
        fields = ['data', 'version', 'updated_at']
        read_only_fields = ['updated_at']

    def validate_data(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError("Calibration data must be a JSON object.")
        raw = json.dumps(value)
        if len(raw.encode('utf-8')) > 4096:
            raise serializers.ValidationError("Calibration data exceeds maximum limit of 4 KB.")
        return value


class UserSerializer(serializers.ModelSerializer):
    profile = ProfileSerializer(read_only=True)
    is_calibrated = serializers.SerializerMethodField()
    is_email_verified = serializers.BooleanField(read_only=True)
    is_age_confirmed = serializers.BooleanField(read_only=True)

    class Meta:
        model = User
        fields = [
            'id',
            'email',
            'profile',
            'is_calibrated',
            'is_email_verified',
            'is_age_confirmed',
            'email_verified_at',
            'age_confirmed_at',
        ]
        read_only_fields = ['id', 'email', 'is_calibrated', 'is_email_verified', 'is_age_confirmed', 'email_verified_at', 'age_confirmed_at']

    def get_is_calibrated(self, obj):
        if hasattr(obj, 'calibration') and isinstance(obj.calibration.data, dict):
            return bool(obj.calibration.data.get('isCalibrated', False))
        return False


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    display_name = serializers.CharField(max_length=100, required=False, allow_blank=True)
    age_confirmed = serializers.BooleanField(required=False, default=True)

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email=normalized).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return normalized

    def validate_password(self, value):
        try:
            validate_password(value)
        except DjangoValidationError as e:
            raise serializers.ValidationError(list(e.messages))
        return value

    def validate_age_confirmed(self, value):
        if value is False:
            raise serializers.ValidationError("You must confirm you meet the age requirement (13+) or have parental consent.")
        return value

    def create(self, validated_data):
        display_name = validated_data.pop('display_name', '').strip()
        age_confirmed = validated_data.pop('age_confirmed', True)

        user = User.objects.create_user(
            email=validated_data['email'],
            password=validated_data['password']
        )
        if age_confirmed:
            user.age_confirmed_at = timezone.now()
            user.save(update_fields=['age_confirmed_at'])

        if display_name:
            user.profile.display_name = display_name
            user.profile.save(update_fields=['display_name'])
        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)


class VerifyEmailSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()


class ResendVerificationSerializer(serializers.Serializer):
    email = serializers.EmailField(required=False)


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    new_password = serializers.CharField(write_only=True, min_length=8)

    def validate_new_password(self, value):
        try:
            validate_password(value)
        except DjangoValidationError as e:
            raise serializers.ValidationError(list(e.messages))
        return value


class DeviceSessionSerializer(serializers.ModelSerializer):
    is_current = serializers.SerializerMethodField()

    class Meta:
        model = DeviceSession
        fields = [
            'id',
            'ua_family',
            'created_at',
            'last_used_at',
            'is_active',
            'is_current',
        ]
        read_only_fields = fields

    def get_is_current(self, obj):
        current_jti = self.context.get('current_jti')
        return bool(current_jti and obj.refresh_token_jti == current_jti)


class ProfileSettingsSerializer(serializers.Serializer):
    settings = serializers.DictField()

    def validate_settings(self, value):
        raw = json.dumps(value)
        if len(raw.encode('utf-8')) > 8192:
            raise serializers.ValidationError("Settings payload exceeds maximum limit of 8 KB.")
        unknown = set(value.keys()) - ALLOWED_SETTINGS_KEYS
        if unknown:
            raise serializers.ValidationError(f"Unknown settings keys: {', '.join(sorted(unknown))}")
        return value


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=8)

    def validate_new_password(self, value):
        try:
            validate_password(value)
        except DjangoValidationError as e:
            raise serializers.ValidationError(list(e.messages))
        return value


class DeleteAccountSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True)
