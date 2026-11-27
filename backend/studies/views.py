import csv
from datetime import datetime, time
import zoneinfo
from django.http import HttpResponse
from django.utils import timezone
from django.db.models import Avg, Sum, Count
from rest_framework import status, generics
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .models import Subject, StudySession, SessionEvent
from .serializers import (
    SubjectSerializer,
    StudySessionListSerializer,
    StudySessionDetailSerializer,
    StudySessionCreateSerializer,
    StudySessionUpdateSerializer,
)


class SubjectListCreateView(generics.ListCreateAPIView):
    """
    List user subjects or create a new subject (up to 30 per user).
    """
    serializer_class = SubjectSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return Subject.objects.filter(user=self.request.user).order_by('name')


class SubjectDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    Retrieve, update or delete a subject.
    Deleting a subject sets sessions' subject to null via on_delete=SET_NULL.
    """
    serializer_class = SubjectSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Subject.objects.filter(user=self.request.user)


class StudySessionBulkCreateView(APIView):
    """
    Bulk create up to 20 sessions at once for offline synchronization.
    Returns HTTP 207 Multi-Status with per-item status (created, duplicate, error).
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        items = request.data
        if not isinstance(items, list):
            return Response(
                {
                    'error': {
                        'code': 'invalid_payload',
                        'message': 'Expected a JSON array of session objects (max 20 items).'
                    }
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        if len(items) > 20:
            return Response(
                {
                    'error': {
                        'code': 'bulk_limit_exceeded',
                        'message': 'Bulk synchronization limit is 20 sessions per request.'
                    }
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        results = []
        from gamification.services import GamificationService
        gamification_service = GamificationService(request.user)

        for item in items:
            client_id = item.get('client_id')
            serializer = StudySessionCreateSerializer(data=item, context={'request': request})
            if serializer.is_valid():
                session = serializer.save()
                is_duplicate = getattr(serializer, 'is_duplicate', False)
                rewards = gamification_service.apply_session(session)
                results.append({
                    'client_id': client_id,
                    'status': 'duplicate' if is_duplicate else 'created',
                    'id': str(session.id),
                    'rewards': rewards,
                })
            else:
                errors = serializer.errors
                reason = "Validation failed: " + "; ".join(
                    [f"{field}: {' '.join(str(e) for e in err)}" if isinstance(err, list) else f"{field}: {err}"
                     for field, err in errors.items()]
                )
                results.append({
                    'client_id': client_id,
                    'status': 'error',
                    'reason': reason,
                    'fields': errors,
                })

        return Response({'results': results}, status=status.HTTP_207_MULTI_STATUS)


class StudySessionListCreateView(generics.ListCreateAPIView):
    """
    GET: Paginated list of study sessions with query filters.
    POST: Create a study session with nested events (idempotent by client_id).
    """
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return StudySessionCreateSerializer
        return StudySessionListSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        session = serializer.save()

        is_duplicate = getattr(serializer, 'is_duplicate', False)
        output_serializer = StudySessionDetailSerializer(session)

        # Apply gamification rewards (idempotent)
        from gamification.services import GamificationService
        rewards = GamificationService(request.user).apply_session(session)

        data = dict(output_serializer.data)
        data['rewards'] = rewards

        return Response(
            data,
            status=status.HTTP_200_OK if is_duplicate else status.HTTP_201_CREATED
        )

    def get_queryset(self):
        from accounts.profile_context import resolve_active_student_profile, scope_queryset_to_profile
        user = self.request.user
        queryset = StudySession.objects.filter(user=user).select_related('subject')
        active_sp = resolve_active_student_profile(self.request)
        queryset = scope_queryset_to_profile(queryset, active_sp)

        # Filter by subject ID
        subject_id = self.request.query_params.get('subject')
        if subject_id:
            queryset = queryset.filter(subject_id=subject_id)

        # Filter by date range
        date_from = self.request.query_params.get('date_from')
        if date_from:
            try:
                dt_from = datetime.fromisoformat(date_from)
                queryset = queryset.filter(started_at__gte=dt_from)
            except ValueError:
                pass

        date_to = self.request.query_params.get('date_to')
        if date_to:
            try:
                dt_to = datetime.fromisoformat(date_to)
                queryset = queryset.filter(ended_at__lte=dt_to)
            except ValueError:
                pass

        # Filter by minimum focus score
        min_score = self.request.query_params.get('min_score')
        if min_score:
            try:
                queryset = queryset.filter(focus_score__gte=float(min_score))
            except ValueError:
                pass

        # Filter by pomodoro_run_id
        pomodoro_run_id = self.request.query_params.get('pomodoro_run_id')
        if pomodoro_run_id:
            queryset = queryset.filter(pomodoro_run_id=pomodoro_run_id)

        # Ordering
        ordering = self.request.query_params.get('ordering', '-started_at')
        if ordering in ['started_at', '-started_at', 'duration_seconds', '-duration_seconds', 'focus_score', '-focus_score']:
            queryset = queryset.order_by(ordering)
        else:
            queryset = queryset.order_by('-started_at')

        return queryset


class StudySessionDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    Retrieve full session with events, or update notes/subject, or delete session.
    Strictly isolated to request.user (returns 404 for other users).
    """
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return StudySession.objects.filter(user=self.request.user).select_related('subject').prefetch_related('events')

    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return StudySessionUpdateSerializer
        return StudySessionDetailSerializer

    def perform_destroy(self, instance):
        user = instance.user
        instance.delete()
        # Clean up session/pomodoro ledger rows and refresh stats
        from gamification.services import GamificationService
        GamificationService(user).recompute_user()


class StudySessionExportCSVView(APIView):
    """
    Download a CSV file containing all study sessions of the authenticated user.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        sessions = StudySession.objects.filter(user=user).select_related('subject').order_by('-started_at')

        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="focusmate_sessions.csv"'

        writer = csv.writer(response)
        writer.writerow([
            'id',
            'client_id',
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
            'subject_name',
            'blink_count',
            'yawn_count',
            'microsleep_count',
            'avg_perclos',
            'max_perclos',
            'alerts_level1',
            'alerts_level2',
            'alerts_level3',
            'sensitivity',
            'device_type',
            'notes',
        ])

        for s in sessions:
            writer.writerow([
                str(s.id),
                str(s.client_id),
                s.started_at.isoformat(),
                s.ended_at.isoformat(),
                s.duration_seconds,
                s.focused_seconds,
                s.reading_seconds,
                s.distracted_seconds,
                s.drowsy_seconds,
                s.away_seconds,
                s.focus_score,
                s.longest_focus_streak_seconds,
                s.subject.name if s.subject else '',
                s.blink_count,
                s.yawn_count,
                s.microsleep_count,
                s.avg_perclos,
                s.max_perclos,
                s.alerts_level1,
                s.alerts_level2,
                s.alerts_level3,
                s.sensitivity,
                s.device_type,
                s.notes,
            ])

        return response


class StudySessionTodaySummaryView(APIView):
    """
    Calculates today's summary statistics in the user's configured timezone.
    Returns total minutes, average focus score, session count, daily goal, and progress.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        tz_str = getattr(user.profile, 'timezone', 'Asia/Dhaka')

        try:
            user_tz = zoneinfo.ZoneInfo(tz_str)
        except Exception:
            user_tz = zoneinfo.ZoneInfo('Asia/Dhaka')

        # Compute start of today in user's timezone
        now_user = timezone.now().astimezone(user_tz)
        start_of_day_user = datetime.combine(now_user.date(), time.min).replace(tzinfo=user_tz)

        # Filter sessions started today in that timezone
        sessions_today = StudySession.objects.filter(
            user=user,
            started_at__gte=start_of_day_user
        )

        agg = sessions_today.aggregate(
            total_seconds=Sum('duration_seconds'),
            avg_score=Avg('focus_score'),
            count=Count('id')
        )

        total_seconds = agg['total_seconds'] or 0
        total_minutes = round(total_seconds / 60)
        avg_score = round(agg['avg_score'] or 0.0, 1)
        count = agg['count'] or 0

        daily_goal = getattr(user.profile, 'daily_goal_minutes', 120)
        progress_pct = round((total_minutes / daily_goal) * 100) if daily_goal > 0 else 0

        return Response({
            'date': str(now_user.date()),
            'timezone': str(user_tz),
            'total_minutes': total_minutes,
            'focus_score': avg_score,
            'session_count': count,
            'daily_goal_minutes': daily_goal,
            'goal_progress_percent': min(100, progress_pct),
        }, status=status.HTTP_200_OK)
