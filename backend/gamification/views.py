"""
FocusMate AI - Gamification API Views
REST endpoints for student XP ledger, level progress, streaks, badges, quests, and share cards.
All endpoints require authentication and are strictly isolated to request.user.
"""

from datetime import datetime, date, timedelta
from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.throttling import UserRateThrottle
from rest_framework.pagination import PageNumberPagination

from studies.models import StudySession
from .models import XPLedger, UserBadge
from .serializers import XPLedgerSerializer
from .services import GamificationService, get_user_timezone, get_local_date_str, session_to_dict
from .engine import STREAK_QUALIFYING_SECONDS


class StandardPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 100


class RecomputeRateThrottle(UserRateThrottle):
    rate = '3/hour'
    scope = 'recompute'


class GamificationMeView(APIView):
    """
    GET /api/v1/gamification/me/
    Returns full gamification state: level, total XP, streak, freezes, daily goal progress, and today's quests.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        service = GamificationService(request.user)
        data = service.get_user_dashboard()
        return Response(data, status=status.HTTP_200_OK)


class XPHistoryView(generics.ListAPIView):
    """
    GET /api/v1/gamification/xp-history/
    Paginated list of XP ledger entries for the user, newest first.
    Filters: ?source_type=...&from_date=...&to_date=...
    """
    permission_classes = [IsAuthenticated]
    serializer_class = XPLedgerSerializer
    pagination_class = StandardPagination

    def get_queryset(self):
        qs = XPLedger.objects.filter(user=self.request.user).order_by('-created_at')

        source_type = self.request.query_params.get('source_type')
        if source_type:
            qs = qs.filter(source_type=source_type)

        from_date = self.request.query_params.get('from_date')
        if from_date:
            try:
                qs = qs.filter(awarded_for_date__gte=date.fromisoformat(from_date))
            except ValueError:
                pass

        to_date = self.request.query_params.get('to_date')
        if to_date:
            try:
                qs = qs.filter(awarded_for_date__lte=date.fromisoformat(to_date))
            except ValueError:
                pass

        return qs


class BadgesListView(APIView):
    """
    GET /api/v1/gamification/badges/
    All badge definitions with earned status, awarded timestamp, progress, and tier.
    Hidden badges are masked until unlocked.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        service = GamificationService(request.user)
        dashboard = service.get_user_dashboard()
        badges = dashboard.get('badges', [])

        # Mask details for unearned hidden badges
        sanitized = []
        for b in badges:
            item = dict(b)
            if item.get('hidden') and not item.get('earned'):
                item['name_masked'] = '???'
            sanitized.append(item)

        return Response({'badges': sanitized}, status=status.HTTP_200_OK)


class StreakCalendarView(APIView):
    """
    GET /api/v1/gamification/streak-calendar/
    Last 90 days streak status: date, qualifies, frozen, focused_seconds.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        service = GamificationService(request.user)
        dashboard = service.get_user_dashboard()
        profile = getattr(request.user, 'profile', None)
        tz = get_user_timezone(profile)

        today_d = datetime.now(tz).date()
        start_d = today_d - timedelta(days=89)

        # Map focused seconds for the last 90 days
        sessions = StudySession.objects.filter(
            user=request.user,
            ended_at__gte=datetime.combine(start_d, datetime.min.time(), tzinfo=tz)
        )

        daily_foc: dict[str, int] = {}
        for s in sessions:
            d_str = get_local_date_str(s.ended_at, tz)
            foc = s.focused_seconds + s.reading_seconds
            daily_foc[d_str] = daily_foc.get(d_str, 0) + foc

        frozen_days_set = set(dashboard['streak'].get('frozen_days_recent', []))

        days_data = []
        curr = start_d
        while curr <= today_d:
            d_str = curr.isoformat()
            foc = daily_foc.get(d_str, 0)
            qualifies = foc >= STREAK_QUALIFYING_SECONDS
            is_frozen = d_str in frozen_days_set

            days_data.append({
                'date': d_str,
                'qualifies': qualifies,
                'frozen': is_frozen,
                'focused_seconds': foc,
            })
            curr += timedelta(days=1)

        return Response({
            'days': days_data,
            'current_streak': dashboard['streak']['current'],
            'longest_streak': dashboard['streak']['longest'],
            'freezes_available': dashboard['streak']['freezes_available'],
        }, status=status.HTTP_200_OK)


class RecomputeGamificationView(APIView):
    """
    POST /api/v1/gamification/recompute/
    Recompute user's stats from scratch. Throttled to 3 calls per hour.
    """
    permission_classes = [IsAuthenticated]
    throttle_classes = [RecomputeRateThrottle]

    def post(self, request):
        service = GamificationService(request.user)
        service.recompute_user()
        data = service.get_user_dashboard()
        return Response({
            'message': 'Gamification state recomputed successfully.',
            'state': data,
        }, status=status.HTTP_200_OK)


class ShareDataView(APIView):
    """
    GET /api/v1/gamification/share-data/?period=today|week|session&session_id=...
    Extracts summary numbers strictly for the client-side share card generator.
    Zero video, frames, or biometric data.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        period = request.query_params.get('period', 'today')
        session_id = request.query_params.get('session_id')

        service = GamificationService(request.user)
        dashboard = service.get_user_dashboard()
        profile = getattr(request.user, 'profile', None)
        tz = get_user_timezone(profile)
        today_d = datetime.now(tz).date()

        focus_score = 0.0
        total_seconds = 0
        focused_seconds = 0

        if period == 'session' and session_id:
            s = StudySession.objects.filter(user=request.user, id=session_id).first()
            if s:
                total_seconds = s.duration_seconds
                focused_seconds = s.focused_seconds + s.reading_seconds
                focus_score = s.focus_score
        elif period == 'week':
            week_start = today_d - timedelta(days=today_d.weekday())
            sessions = StudySession.objects.filter(
                user=request.user,
                ended_at__gte=datetime.combine(week_start, datetime.min.time(), tzinfo=tz)
            )
            for s in sessions:
                total_seconds += s.duration_seconds
                focused_seconds += (s.focused_seconds + s.reading_seconds)
            focus_score = round((focused_seconds / total_seconds) * 100, 1) if total_seconds > 0 else 0.0
        else:
            # 'today'
            sessions = StudySession.objects.filter(
                user=request.user,
                ended_at__gte=datetime.combine(today_d, datetime.min.time(), tzinfo=tz)
            )
            for s in sessions:
                total_seconds += s.duration_seconds
                focused_seconds += (s.focused_seconds + s.reading_seconds)
            focus_score = round((focused_seconds / total_seconds) * 100, 1) if total_seconds > 0 else 0.0

        # Highest earned badge
        earned_badges = [b for b in dashboard.get('badges', []) if b.get('earned')]
        tier_weights = {'GOLD': 3, 'SILVER': 2, 'BRONZE': 1}
        earned_badges.sort(key=lambda b: tier_weights.get(b['tier'], 0), reverse=True)
        top_badge = earned_badges[0]['code'] if earned_badges else None

        return Response({
            'period': period,
            'focus_score': focus_score,
            'total_seconds': total_seconds,
            'focused_seconds': focused_seconds,
            'streak': dashboard['streak']['current'],
            'level': dashboard['level'],
            'top_badge': top_badge,
        }, status=status.HTTP_200_OK)
