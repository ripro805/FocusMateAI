from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import (
    Organization,
    OrgMember,
    OrgInvite,
    Classroom,
    ClassTeacher,
    Enrollment,
    Announcement,
    StudyHall,
    ViewAudit,
    SeatLicense,
    SeatAssignment,
    WeeklyCohortSnapshot,
)
from .rules import is_staff_totp_active

User = get_user_model()


class UserMinimalSerializer(serializers.ModelSerializer):
    display_name = serializers.CharField(source='profile.display_name', read_only=True)

    class Meta:
        model = User
        fields = ['id', 'email', 'display_name']


class OrganizationSerializer(serializers.ModelSerializer):
    members_count = serializers.IntegerField(source='members.count', read_only=True)
    classrooms_count = serializers.IntegerField(source='classrooms.count', read_only=True)

    class Meta:
        model = Organization
        fields = [
            'id',
            'name',
            'slug',
            'billing_contact_email',
            'license_seats',
            'max_classrooms',
            'members_count',
            'classrooms_count',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'members_count', 'classrooms_count']


class OrgMemberSerializer(serializers.ModelSerializer):
    user = UserMinimalSerializer(read_only=True)
    user_email = serializers.EmailField(write_only=True, required=False)
    has_totp = serializers.SerializerMethodField()
    is_totp_active = serializers.SerializerMethodField()

    class Meta:
        model = OrgMember
        fields = [
            'id',
            'organization',
            'user',
            'user_email',
            'role',
            'has_totp',
            'is_totp_active',
            'joined_at',
        ]
        read_only_fields = ['id', 'joined_at', 'has_totp', 'is_totp_active']

    def get_has_totp(self, obj):
        return bool(obj.totp_secret)

    def get_is_totp_active(self, obj):
        return is_staff_totp_active(obj)


class OrgInviteSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrgInvite
        fields = ['id', 'organization', 'email', 'role', 'code', 'expires_at', 'created_at']
        read_only_fields = ['id', 'code', 'created_at']


class ClassroomSerializer(serializers.ModelSerializer):
    student_count = serializers.SerializerMethodField()
    org_name = serializers.CharField(source='organization.name', read_only=True)

    class Meta:
        model = Classroom
        fields = [
            'id',
            'organization',
            'org_name',
            'name',
            'code',
            'subject',
            'grade_level',
            'is_active',
            'student_count',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'code', 'created_at', 'updated_at', 'student_count', 'org_name']

    def get_student_count(self, obj):
        return obj.enrollments.filter(is_active=True).count()


class ClassroomJoinSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=32, required=True)


class EnrollmentSerializer(serializers.ModelSerializer):
    student = UserMinimalSerializer(read_only=True)
    classroom_name = serializers.CharField(source='classroom.name', read_only=True)
    classroom_code = serializers.CharField(source='classroom.code', read_only=True)

    class Meta:
        model = Enrollment
        fields = [
            'id',
            'classroom',
            'classroom_name',
            'classroom_code',
            'student',
            'consent_level',
            'student_pseudonym',
            'is_active',
            'enrolled_at',
        ]
        read_only_fields = ['id', 'student', 'student_pseudonym', 'enrolled_at']


class ConsentUpdateSerializer(serializers.Serializer):
    consent_level = serializers.ChoiceField(
        choices=['none', 'aggregate', 'individual']
    )


class AnnouncementSerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(source='author.user.profile.display_name', read_only=True)
    author_email = serializers.EmailField(source='author.user.email', read_only=True)

    class Meta:
        model = Announcement
        fields = [
            'id',
            'classroom',
            'author',
            'author_name',
            'author_email',
            'title',
            'content',
            'pinned',
            'created_at',
        ]
        read_only_fields = ['id', 'author', 'created_at']


class StudyHallSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudyHall
        fields = [
            'id',
            'classroom',
            'title',
            'is_live',
            'active_students_count',
            'avg_focus_score',
            'started_at',
            'ended_at',
        ]
        read_only_fields = ['id', 'classroom']


class SeatLicenseSerializer(serializers.ModelSerializer):
    active_seats = serializers.IntegerField(source='active_seats_count', read_only=True)
    available_seats = serializers.IntegerField(source='available_seats_count', read_only=True)

    class Meta:
        model = SeatLicense
        fields = [
            'id',
            'organization',
            'total_seats',
            'active_seats',
            'available_seats',
            'expires_at',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']


class SeatAssignRequestSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)


class ViewAuditSerializer(serializers.ModelSerializer):
    viewer_email = serializers.EmailField(source='viewer.email', read_only=True)
    target_student_email = serializers.EmailField(source='target_student.email', read_only=True)
    classroom_name = serializers.CharField(source='classroom.name', read_only=True)

    class Meta:
        model = ViewAudit
        fields = [
            'id',
            'viewer_email',
            'target_student_email',
            'classroom_name',
            'reason',
            'ip_hash',
            'timestamp',
        ]
        read_only_fields = ['id', 'viewer_email', 'target_student_email', 'classroom_name', 'timestamp']


class TOTPVerifySerializer(serializers.Serializer):
    code = serializers.CharField(max_length=8, min_length=6, required=True)
