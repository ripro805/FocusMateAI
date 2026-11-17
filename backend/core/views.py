import os
import hashlib
from datetime import timedelta
from django.conf import settings
from django.core.cache import cache
from django.db import connection
from django.utils import timezone
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated, IsAdminUser

from .models import AppConfig, ClientError, Feedback, DetectionFeedback
from .serializers import (
    AppConfigSerializer,
    ClientErrorSerializer,
    FeedbackSerializer,
    DetectionFeedbackSerializer,
)


class HealthCheckView(APIView):
    """
    Lightweight liveness probe to verify frontend-backend connectivity.
    Open to anonymous access.
    """
    permission_classes = [AllowAny]

    def get(self, request):
        return Response(
            {
                "status": "ok",
                "service": "FocusMate AI",
                "module": 8,
                "timestamp": timezone.now().isoformat()
            },
            status=status.HTTP_200_OK
        )


class ReadinessView(APIView):
    """
    Readiness probe for load balancers / Kubernetes.
    Checks database read connectivity and cache responsiveness.
    Returns 503 if dependencies are down.
    """
    permission_classes = [AllowAny]

    def get(self, request):
        checks = {}
        all_ok = True

        # 1. Database check
        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1;")
                row = cursor.fetchone()
                checks['database'] = 'ok' if row and row[0] == 1 else 'error'
        except Exception as e:
            checks['database'] = f"unhealthy: {str(e)[:100]}"
            all_ok = False

        # 2. Cache check
        try:
            cache_key = "readiness_probe_key"
            cache.set(cache_key, "1", timeout=10)
            val = cache.get(cache_key)
            checks['cache'] = 'ok' if val == "1" else 'degraded'
        except Exception as e:
            checks['cache'] = f"degraded: {str(e)[:100]}"

        status_code = status.HTTP_200_OK if all_ok else status.HTTP_503_SERVICE_UNAVAILABLE
        return Response(
            {
                "ready": all_ok,
                "checks": checks,
                "timestamp": timezone.now().isoformat(),
            },
            status=status_code
        )


class VersionView(APIView):
    """
    Provides version and deployment metadata.
    """
    permission_classes = [AllowAny]

    def get(self, request):
        git_commit = os.getenv('GIT_COMMIT', 'dev-local')
        build_time = os.getenv('BUILD_TIME', '2026-11-17T00:00:00Z')
        environment = os.getenv('DJANGO_ENV', 'dev')

        return Response(
            {
                "app": "FocusMate AI Backend",
                "version": "1.0.0",
                "git_commit": git_commit,
                "build_time": build_time,
                "environment": environment,
            },
            status=status.HTTP_200_OK
        )


class RemoteConfigView(APIView):
    """
    Returns app configuration, active kill-switches, and announcements.
    Cached for 5 minutes.
    """
    permission_classes = [AllowAny]

    def get(self, request):
        cache_key = "focusmate_remote_app_config"
        cached_data = cache.get(cache_key)
        if cached_data:
            return Response(cached_data, status=status.HTTP_200_OK)

        try:
            config = AppConfig.get_solo()
            data = AppConfigSerializer(config).data
            cache.set(cache_key, data, timeout=300)
            return Response(data, status=status.HTTP_200_OK)
        except Exception:
            # Safe fallback defaults if DB is temporarily unavailable
            return Response({
                'maintenance_mode': False,
                'coach_enabled': True,
                'social_enabled': True,
                'signup_enabled': True,
                'min_app_version': '1.0.0',
                'announcement': {},
            }, status=status.HTTP_200_OK)


class ClientErrorView(APIView):
    """
    Ingests client-side uncaught exceptions grouped by fingerprint.
    Retention: 30 days. No PII recorded.
    """
    permission_classes = [AllowAny]
    throttle_scope = 'anon'

    def post(self, request):
        serializer = ClientErrorSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data
        fp = data['fingerprint']

        # Parse user agent
        ua_raw = request.META.get('HTTP_USER_AGENT', '')
        ua_fam = 'Web Browser'
        if 'android' in ua_raw.lower():
            ua_fam = 'Android App/Browser'
        elif 'iphone' in ua_raw.lower() or 'ipad' in ua_raw.lower():
            ua_fam = 'iOS App/Browser'
        elif 'windows' in ua_raw.lower():
            ua_fam = 'Windows Browser'

        err_obj, created = ClientError.objects.get_or_create(
            fingerprint=fp,
            defaults={
                'message': data['message'][:500],
                'component_stack': data.get('component_stack', '')[:2000],
                'app_version': data.get('app_version', '1.0.0'),
                'ua_family': ua_fam,
                'count': 1,
            }
        )
        if not created:
            err_obj.count += 1
            err_obj.last_seen_at = timezone.now()
            err_obj.save(update_fields=['count', 'last_seen_at'])

        return Response({'received': True}, status=status.HTTP_201_CREATED)


class FeedbackView(APIView):
    """
    Ingests general student feedback (bug, feature, praise, other).
    """
    permission_classes = [AllowAny]
    throttle_scope = 'user'

    def post(self, request):
        serializer = FeedbackSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        feedback = serializer.save(
            user=request.user if (request.user and request.user.is_authenticated) else None
        )
        return Response(FeedbackSerializer(feedback).data, status=status.HTTP_201_CREATED)


class DetectionFeedbackView(APIView):
    """
    Ingests numerical and categorical accuracy feedback on alerts ("Was this alert wrong?").
    CRITICAL PRIVACY: Numbers only.
    """
    permission_classes = [AllowAny]
    throttle_scope = 'user'

    def post(self, request):
        serializer = DetectionFeedbackSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user_hash = ''
        if request.user and request.user.is_authenticated:
            user_hash = hashlib.sha256(str(request.user.id).encode('utf-8')).hexdigest()[:24]

        detection_fb = serializer.save(user_hash=user_hash)
        return Response(DetectionFeedbackSerializer(detection_fb).data, status=status.HTTP_201_CREATED)


class OpsStatsView(APIView):
    """
    Operations dashboard summary stats for admins.
    """
    permission_classes = [IsAdminUser]

    def get(self, request):
        from django.contrib.auth import get_user_model
        from studies.models import StudySession

        User = get_user_model()
        now = timezone.now()
        day_ago = now - timedelta(days=1)

        total_users = User.objects.count()
        verified_users = User.objects.filter(email_verified_at__isnull=False).count()
        active_users_24h = User.objects.filter(last_login__gte=day_ago).count()
        total_sessions = StudySession.objects.count()
        sessions_24h = StudySession.objects.filter(started_at__gte=day_ago).count()
        client_errors_24h = ClientError.objects.filter(last_seen_at__gte=day_ago).count()

        return Response({
            'total_users': total_users,
            'verified_users': verified_users,
            'active_users_24h': active_users_24h,
            'total_sessions': total_sessions,
            'sessions_24h': sessions_24h,
            'client_errors_24h': client_errors_24h,
            'timestamp': now.isoformat(),
        }, status=status.HTTP_200_OK)


def error_404(request, exception=None):
    from django.http import JsonResponse
    return JsonResponse(
        {'error': {'code': 'not_found', 'message': 'The requested resource was not found.'}},
        status=404
    )


def error_500(request):
    from django.http import JsonResponse
    return JsonResponse(
        {'error': {'code': 'server_error', 'message': 'An internal server error occurred.'}},
        status=500
    )

