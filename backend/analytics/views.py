"""
FocusMate AI - Analytics API Views
REST endpoints for the analytics dashboard and weekly report.
All endpoints require authentication and are strictly isolated to the requesting user.
"""
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from .services import AnalyticsService


def parse_common_query_params(request):
    """
    Parses ?range=... and ?subject=... query parameters.
    """
    range_str = request.query_params.get('range', '30d')
    if range_str not in ('7d', '30d', '90d', '365d', 'all'):
        range_str = '30d'

    subject_raw = request.query_params.get('subject')
    subject_id = None
    if subject_raw is not None and subject_raw != '':
        try:
            subject_id = int(subject_raw)
        except ValueError:
            if subject_raw.lower() in ('null', 'none', '0'):
                subject_id = 0

    return range_str, subject_id


class OverviewView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        range_str, subject_id = parse_common_query_params(request)
        service = AnalyticsService(request.user)
        data = service.get_overview(range_str, subject_id)
        return Response(data, status=status.HTTP_200_OK)


class DailyView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        range_str, subject_id = parse_common_query_params(request)
        service = AnalyticsService(request.user)
        data = service.get_daily(range_str, subject_id)
        return Response(data, status=status.HTTP_200_OK)


class StateSplitView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        range_str, subject_id = parse_common_query_params(request)
        service = AnalyticsService(request.user)
        data = service.get_state_split(range_str, subject_id)
        return Response(data, status=status.HTTP_200_OK)


class HourlyView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        range_str, subject_id = parse_common_query_params(request)
        service = AnalyticsService(request.user)
        data = service.get_hourly(range_str, subject_id)
        return Response(data, status=status.HTTP_200_OK)


class WeekdayHourView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        range_str, subject_id = parse_common_query_params(request)
        service = AnalyticsService(request.user)
        data = service.get_weekday_hour(range_str, subject_id)
        return Response(data, status=status.HTTP_200_OK)


class HeatmapView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        service = AnalyticsService(request.user)
        data = service.get_heatmap()
        return Response(data, status=status.HTTP_200_OK)


class SubjectsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        range_str, _ = parse_common_query_params(request)
        service = AnalyticsService(request.user)
        data = service.get_subjects(range_str)
        return Response(data, status=status.HTTP_200_OK)


class DurationBucketsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        range_str, subject_id = parse_common_query_params(request)
        service = AnalyticsService(request.user)
        data = service.get_duration_buckets(range_str, subject_id)
        return Response(data, status=status.HTTP_200_OK)


class SessionTimelineView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        service = AnalyticsService(request.user)
        data = service.get_session_timeline(pk)
        if not data:
            return Response(
                {'error': {'code': 'not_found', 'message': 'Session not found.'}},
                status=status.HTTP_404_NOT_FOUND
            )
        return Response(data, status=status.HTTP_200_OK)


class InsightsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        range_str, subject_id = parse_common_query_params(request)
        service = AnalyticsService(request.user)
        data = service.get_insights(range_str, subject_id)
        return Response(data, status=status.HTTP_200_OK)


class WeeklyReportView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        week_str = request.query_params.get('week')
        service = AnalyticsService(request.user)
        data = service.get_weekly_report(week_str)
        return Response(data, status=status.HTTP_200_OK)


class PhoneView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        range_str, subject_id = parse_common_query_params(request)
        service = AnalyticsService(request.user)
        data = service.get_phone_analytics(range_str, subject_id)
        return Response(data, status=status.HTTP_200_OK)


class WebView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        range_str, subject_id = parse_common_query_params(request)
        service = AnalyticsService(request.user)
        data = service.get_web_analytics(range_str, subject_id)
        return Response(data, status=status.HTTP_200_OK)
