from django.db.models import Avg, Sum
from django.shortcuts import get_object_or_404
from rest_framework import serializers, views, status, permissions
from rest_framework.response import Response

from studies.models import StudySession, StudyTask
from .models import StudentProfile
from .profile_context import ensure_default_student_profile, scope_queryset_to_profile


class StudentProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentProfile
        fields = [
            'id',
            'display_name',
            'avatar',
            'is_default',
            'daily_goal_minutes',
            'timezone',
            'language',
            'settings',
            'parent_can_view',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'is_default', 'created_at', 'updated_at']

    def validate_display_name(self, value):
        val = value.strip()
        if not val:
            raise serializers.ValidationError("Display name cannot be empty.")
        return val

    def validate_daily_goal_minutes(self, value):
        if value < 10 or value > 720:
            raise serializers.ValidationError("Daily goal must be between 10 and 720 minutes.")
        return value


class StudentProfileListCreateView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        default_sp = ensure_default_student_profile(request.user)
        profiles = StudentProfile.objects.filter(owner=request.user)
        active_id = (
            str(request.user.profile.active_student_profile_id)
            if getattr(request.user, 'profile', None) and request.user.profile.active_student_profile_id
            else str(default_sp.id)
        )
        return Response({
            'active_profile_id': active_id,
            'profiles': StudentProfileSerializer(profiles, many=True).data,
        })

    def post(self, request):
        ensure_default_student_profile(request.user)
        if StudentProfile.objects.filter(owner=request.user).count() >= 10:
            return Response(
                {'detail': 'Maximum limit of 10 student profiles per account reached.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        serializer = StudentProfileSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        sp = serializer.save(owner=request.user, is_default=False)
        return Response(StudentProfileSerializer(sp).data, status=status.HTTP_201_CREATED)


class StudentProfileDetailView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, profile_id):
        sp = get_object_or_404(StudentProfile, id=profile_id, owner=request.user)
        return Response(StudentProfileSerializer(sp).data)

    def patch(self, request, profile_id):
        sp = get_object_or_404(StudentProfile, id=profile_id, owner=request.user)
        serializer = StudentProfileSerializer(sp, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()
        return Response(StudentProfileSerializer(updated).data)

    def delete(self, request, profile_id):
        sp = get_object_or_404(StudentProfile, id=profile_id, owner=request.user)
        if sp.is_default:
            return Response(
                {'detail': 'Cannot delete the default account profile.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        base_profile = getattr(request.user, 'profile', None)
        default_sp = ensure_default_student_profile(request.user)
        if base_profile and base_profile.active_student_profile_id == sp.id:
            base_profile.active_student_profile = default_sp
            base_profile.save(update_fields=['active_student_profile'])
        sp.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class StudentProfileActivateView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, profile_id):
        sp = get_object_or_404(StudentProfile, id=profile_id, owner=request.user)
        base_profile = request.user.profile
        base_profile.active_student_profile = sp
        base_profile.save(update_fields=['active_student_profile'])
        return Response({
            'active_profile_id': str(sp.id),
            'profile': StudentProfileSerializer(sp).data,
        })


class StudentProfileSummaryView(views.APIView):
    """
    Authorized parent/account summary for a specific StudentProfile.
    Enforces ownership and parent_can_view privacy permission.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, profile_id):
        sp = get_object_or_404(StudentProfile, id=profile_id, owner=request.user)
        is_parent = getattr(getattr(request.user, 'profile', None), 'role', 'student') == 'parent'
        if is_parent and not sp.parent_can_view:
            return Response(
                {'detail': 'Parent summary viewing is disabled for this profile.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        sessions = scope_queryset_to_profile(StudySession.objects.filter(user=request.user), sp)
        tasks = scope_queryset_to_profile(StudyTask.objects.filter(user=request.user), sp)

        total_secs = sessions.aggregate(s=Sum('duration_seconds'))['s'] or 0
        avg_focus = sessions.aggregate(a=Avg('focus_score'))['a'] or 0.0

        return Response({
            'profile': StudentProfileSerializer(sp).data,
            'sessions_count': sessions.count(),
            'total_study_minutes': round(total_secs / 60.0, 1),
            'avg_focus_score': round(float(avg_focus), 1),
            'tasks_total': tasks.count(),
            'tasks_completed': tasks.filter(status='completed').count(),
        })
