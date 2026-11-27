"""
FocusMate AI - Coach API Views
11 user-isolated REST endpoints with consent enforcement, quota management,
graceful degradation, and strict role checks.
"""

from datetime import timedelta
import logging
from django.utils import timezone
from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.pagination import PageNumberPagination
from accounts.permissions import IsEmailVerified

from .constants import (
    CURRENT_CONSENT_VERSION,
    WEEKLY_CONTEXT_ALLOWLIST,
    DEBRIEF_CONTEXT_ALLOWLIST,
    NEVER_SENT_FIELDS,
    ALLOWLIST_FIELD_LABELS,
    NEVER_SENT_LABELS,
    DEFAULT_GLOBAL_DAILY_TOKEN_BUDGET,
)
from .models import CoachConsent, CoachReport, CoachUsage, CoachGlobalUsage
from .serializers import (
    CoachConsentSerializer,
    CoachConsentActionSerializer,
    CoachReportSerializer,
    CoachFeedbackSerializer,
    AskCoachSerializer,
    WeeklyPlanRequestSerializer,
)
from .services import CoachService, CoachQuotaExceeded
from .context import build_weekly_context, build_debrief_context
from .predictors import calculate_user_fatigue_onset, suggest_adaptive_pomodoro, get_break_nudge_minute

logger = logging.getLogger('focusmate.coach.views')


def check_parent_account(user):
    """Returns True if the user has a parent account role."""
    if hasattr(user, 'profile') and user.profile.role == 'parent':
        return True
    return False


def is_user_consented(user):
    """Checks if user has actively consented to the current coach version."""
    if not hasattr(user, 'coach_consent'):
        return False
    return user.coach_consent.is_active


class CoachPagination(PageNumberPagination):
    page_size = 15
    page_size_query_param = 'page_size'
    max_page_size = 50


class CoachStatusView(APIView):
    """
    GET /api/v1/coach/status/
    Returns coach readiness, consent state, plan quotas, and fallback status.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if check_parent_account(request.user):
            return Response(
                {'error': {'code': 'PARENT_ACCOUNT', 'message': 'Parent accounts do not have access to the AI Coach.'}},
                status=status.HTTP_403_FORBIDDEN
            )

        user = request.user
        service = CoachService(user)
        plan = getattr(getattr(user, 'profile', None), 'plan', 'free') or 'free'

        consented = is_user_consented(user)
        enabled = CoachService.is_coach_enabled()
        budget_exceeded = CoachService.is_global_budget_exceeded()
        fallback_only = (not enabled) or budget_exceeded

        quotas = {
            'weekly_plan': service.get_remaining_quota('weekly_plan'),
            'debrief': service.get_remaining_quota('debrief'),
            'ask': service.get_remaining_quota('ask'),
        }

        return Response({
            'enabled': enabled,
            'consented': consented,
            'consent_version_required': CURRENT_CONSENT_VERSION,
            'plan': plan,
            'quotas_remaining': quotas,
            'fallback_only': fallback_only,
        })


class CoachConsentInfoView(APIView):
    """
    GET /api/v1/coach/consent-info/
    Lists exact allow-list fields with localized labels, never-sent list, and consent version.
    Publicly accessible to authenticated users so they see transparency before enabling.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        allow_fields = []
        for f in sorted(WEEKLY_CONTEXT_ALLOWLIST):
            labels = ALLOWLIST_FIELD_LABELS.get(f, {'bn': f, 'en': f})
            allow_fields.append({
                'field': f,
                'label_bn': labels['bn'],
                'label_en': labels['en'],
            })

        never_sent = []
        for f in NEVER_SENT_FIELDS:
            labels = NEVER_SENT_LABELS.get(f, {'bn': f, 'en': f})
            never_sent.append({
                'key': f,
                'label_bn': labels['bn'],
                'label_en': labels['en'],
            })

        return Response({
            'current_consent_version': CURRENT_CONSENT_VERSION,
            'allow_list': allow_fields,
            'never_sent': never_sent,
        })


class CoachConsentActionView(APIView):
    """
    POST /api/v1/coach/consent/
    Grant or revoke user consent.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        if check_parent_account(request.user):
            return Response(
                {'error': {'code': 'PARENT_ACCOUNT', 'message': 'Parent accounts do not have access to the AI Coach.'}},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = CoachConsentActionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        accept = serializer.validated_data['accept']

        consent, _ = CoachConsent.objects.get_or_create(user=request.user)
        if accept:
            consent.grant(CURRENT_CONSENT_VERSION)
        else:
            consent.revoke()

        return Response(CoachConsentSerializer(consent).data, status=status.HTTP_200_OK)


class WeeklyPlanView(APIView):
    """
    POST /api/v1/coach/weekly-plan/
    Generates or retrieves cached weekly study plan.
    Requires consent and verified email.
    """
    permission_classes = [permissions.IsAuthenticated, IsEmailVerified]

    def post(self, request):
        if check_parent_account(request.user):
            return Response(
                {'error': {'code': 'PARENT_ACCOUNT', 'message': 'Parent accounts do not have access to the AI Coach.'}},
                status=status.HTTP_403_FORBIDDEN
            )

        if not is_user_consented(request.user):
            return Response(
                {'error': {'code': 'COACH_CONSENT_REQUIRED', 'message': 'Coach consent is required to generate study plans.'}},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = WeeklyPlanRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        week_key = serializer.validated_data.get('week')

        # Default week key to current ISO week
        today = timezone.now().date()
        year, week_num, _ = today.isocalendar()
        if not week_key:
            week_key = f"{year}-W{week_num:02d}"

        # Build allow-listed context from user's analytics
        from analytics.services import AnalyticsService
        from gamification.models import GamificationStats

        analytics_svc = AnalyticsService(request.user)
        overview_data = analytics_svc.get_overview(range_str='7d')
        daily_series = analytics_svc.get_daily(range_str='7d')
        hourly_series = analytics_svc.get_hourly(range_str='7d')
        subjects_summary = analytics_svc.get_subjects(range_str='7d')

        delta = overview_data.get('delta') or {}
        analytics_overview = {
            'total_focused_minutes': round(overview_data.get('focused_seconds', 0) / 60),
            'weighted_focus_score': overview_data.get('weighted_focus_score', 0),
            'delta_minutes_vs_prev': round(delta.get('score_points', 0) or 0) if isinstance(delta, dict) else 0,
            'delta_score_points': delta.get('score_points', 0) if isinstance(delta, dict) else 0,
            'days_studied': overview_data.get('days_studied', 0),
            'daily_goal_minutes': getattr(getattr(request.user, 'profile', None), 'daily_goal_minutes', 120),
            'goal_days_hit': overview_data.get('goal_hit_days', 0),
            'session_count': overview_data.get('sessions_count', 0),
            'avg_session_minutes': round(overview_data.get('avg_session_seconds', 0) / 60),
            'sweet_spot_bucket_label': '25-45m',
        }

        profile = getattr(request.user, 'profile', None)
        gamification_stats = None
        stats_obj = GamificationStats.objects.filter(user=request.user).first()
        if stats_obj:
            gamification_stats = {
                'level_title': stats_obj.level_title,
                'current_streak': stats_obj.current_streak,
            }

        context, subject_mapping = build_weekly_context(
            analytics_overview=analytics_overview,
            daily_series=daily_series,
            hourly_series=hourly_series,
            subjects_summary=subjects_summary,
            user_profile=profile,
            gamification_stats=gamification_stats,
        )

        service = CoachService(request.user)
        try:
            report = service.generate_weekly_plan(context, subject_mapping, week_key)
            return Response(CoachReportSerializer(report).data, status=status.HTTP_200_OK)
        except CoachQuotaExceeded as qe:
            return Response(
                {'error': {'code': 'COACH_QUOTA', 'message': str(qe)}},
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )


class SessionDebriefView(APIView):
    """
    POST /api/v1/coach/debrief/{session_id}/
    Provides instant, compassionate debrief on completed study session (>= 10 min).
    """
    permission_classes = [permissions.IsAuthenticated, IsEmailVerified]

    def post(self, request, session_id):
        if check_parent_account(request.user):
            return Response(
                {'error': {'code': 'PARENT_ACCOUNT', 'message': 'Parent accounts do not have access to the AI Coach.'}},
                status=status.HTTP_403_FORBIDDEN
            )

        if not is_user_consented(request.user):
            return Response(
                {'error': {'code': 'COACH_CONSENT_REQUIRED', 'message': 'Coach consent is required to generate session debriefs.'}},
                status=status.HTTP_403_FORBIDDEN
            )

        from studies.models import StudySession
        session = StudySession.objects.filter(id=session_id, user=request.user).first()
        if not session:
            # Also try client_id
            session = StudySession.objects.filter(client_id=session_id, user=request.user).first()

        if not session:
            return Response(
                {'error': {'code': 'SESSION_NOT_FOUND', 'message': 'Study session not found.'}},
                status=status.HTTP_404_NOT_FOUND
            )

        if session.duration_seconds < 600:  # 10 minutes
            return Response(
                {'error': {'code': 'SESSION_TOO_SHORT', 'message': 'Debrief is only available for sessions 10 minutes or longer.'}},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Build debrief context
        context, subject_mapping = build_debrief_context(session)
        lang = getattr(getattr(request.user, 'profile', None), 'coach_language', 'bn') or 'bn'

        service = CoachService(request.user)
        try:
            report = service.generate_debrief(context, subject_mapping, str(session.id), language=lang)
            return Response(CoachReportSerializer(report).data, status=status.HTTP_200_OK)
        except CoachQuotaExceeded as qe:
            return Response(
                {'error': {'code': 'COACH_QUOTA', 'message': str(qe)}},
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )


class AskCoachView(APIView):
    """
    POST /api/v1/coach/ask/
    Answers student questions on study habits, exam strategies, and routines.
    Pre-LLM crisis intervention filter and injection hardening applied.
    """
    permission_classes = [permissions.IsAuthenticated, IsEmailVerified]

    def post(self, request):
        if check_parent_account(request.user):
            return Response(
                {'error': {'code': 'PARENT_ACCOUNT', 'message': 'Parent accounts do not have access to the AI Coach.'}},
                status=status.HTTP_403_FORBIDDEN
            )

        if not is_user_consented(request.user):
            return Response(
                {'error': {'code': 'COACH_CONSENT_REQUIRED', 'message': 'Coach consent is required to ask questions.'}},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = AskCoachSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        question = serializer.validated_data['question']
        language = serializer.validated_data.get('language') or getattr(getattr(request.user, 'profile', None), 'coach_language', 'bn') or 'bn'

        service = CoachService(request.user)
        try:
            report = service.ask_coach(question, language=language)
            return Response(CoachReportSerializer(report).data, status=status.HTTP_200_OK)
        except CoachQuotaExceeded as qe:
            return Response(
                {'error': {'code': 'COACH_QUOTA', 'message': str(qe)}},
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )


class CoachReportsListView(APIView):
    """
    GET /api/v1/coach/reports/
    Returns paginated history of reports generated for request.user.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        reports = CoachReport.objects.filter(user=request.user).order_by('-created_at')
        kind = request.query_params.get('kind')
        if kind in ('weekly_plan', 'debrief', 'ask'):
            reports = reports.filter(kind=kind)

        paginator = CoachPagination()
        page = paginator.paginate_queryset(reports, request)
        serializer = CoachReportSerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)


class CoachFeedbackView(APIView):
    """
    POST /api/v1/coach/reports/{id}/feedback/
    Submits thumbs up (+1) or thumbs down (-1) on a report.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, report_id):
        report = CoachReport.objects.filter(id=report_id, user=request.user).first()
        if not report:
            return Response(
                {'error': {'code': 'REPORT_NOT_FOUND', 'message': 'Report not found.'}},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = CoachFeedbackSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        report.feedback = serializer.validated_data['value']
        report.save(update_fields=['feedback'])

        return Response({'status': 'feedback_recorded', 'feedback': report.feedback}, status=status.HTTP_200_OK)


class CoachDataDeleteView(APIView):
    """
    DELETE /api/v1/coach/data/
    Completely purges all coach reports and usage metrics for request.user.
    Revokes active consent.
    """
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request):
        user = request.user
        deleted_reports, _ = CoachReport.objects.filter(user=user).delete()
        deleted_usage, _ = CoachUsage.objects.filter(user=user).delete()

        if hasattr(user, 'coach_consent'):
            user.coach_consent.revoke()

        return Response(
            {
                'status': 'deleted',
                'reports_deleted': deleted_reports,
                'usage_records_deleted': deleted_usage,
            },
            status=status.HTTP_200_OK
        )


class PredictionsView(APIView):
    """
    GET /api/v1/coach/predictions/
    Rule-based fatigue onset, adaptive Pomodoro suggestion, and break nudge time.
    NO consent needed, NO external LLM call, user's own study history only.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        fatigue_data = calculate_user_fatigue_onset(user)
        adaptive_pomodoro = suggest_adaptive_pomodoro(user)
        break_nudge_minute = get_break_nudge_minute(user)

        return Response({
            'fatigue_onset_minutes': fatigue_data['fatigue_onset_minutes'],
            'adaptive_pomodoro': {
                'focus_minutes': adaptive_pomodoro['focus_minutes'],
                'break_minutes': adaptive_pomodoro['break_minutes'],
                'reason': adaptive_pomodoro['reason'],
            },
            'confidence': fatigue_data['confidence'],
            'sample_size': fatigue_data['sample_size'],
            'break_nudge_minute': break_nudge_minute,
        })


class CoachHealthView(APIView):
    """
    GET /api/v1/coach/health/
    Admin/staff only health monitor for provider status and daily global budget consumption.
    """
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        today = timezone.now().date()
        global_usage = CoachGlobalUsage.objects.filter(date=today).first()
        budget = int(os.environ.get('COACH_GLOBAL_DAILY_TOKEN_BUDGET', DEFAULT_GLOBAL_DAILY_TOKEN_BUDGET))
        tokens_used = global_usage.tokens if global_usage else 0

        return Response({
            'enabled': CoachService.is_coach_enabled(),
            'provider': os.environ.get('LLM_PROVIDER', 'mock'),
            'today': str(today),
            'global_tokens_used': tokens_used,
            'global_budget': budget,
            'budget_exceeded': tokens_used >= budget,
        })


class TaskRecommendationsView(APIView):
    """
    GET /api/v1/coach/task-recommendations/
    Module 13: Analyzes user's incomplete and upcoming StudyTasks alongside
    adaptive Pomodoro predictions and the latest Weekly Study Plan.
    Never fabricates completed work or progress.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        from studies.models import StudyTask
        from studies.task_serializers import is_task_overdue, compute_progress

        user = request.user
        now = timezone.now()
        today = timezone.localdate()
        lang = getattr(getattr(user, 'profile', None), 'coach_language', 'bn') or 'bn'

        incomplete_tasks = list(
            StudyTask.objects.filter(user=user)
            .exclude(status='completed')
            .select_related('subject')
            .prefetch_related('subtasks')
        )

        adaptive_pomodoro = suggest_adaptive_pomodoro(user)
        block_mins = adaptive_pomodoro.get('focus_minutes', 25) or 25

        latest_plan = CoachReport.objects.filter(
            user=user, kind='weekly_plan'
        ).order_by('-created_at').first()
        plan_days = []
        if latest_plan and isinstance(latest_plan.output, dict):
            plan_days = latest_plan.output.get('days', []) or []

        priority_weights = {'urgent': 40, 'high': 30, 'medium': 20, 'low': 10}
        recommendations = []

        for task in incomplete_tasks:
            overdue = is_task_overdue(task, now=now, today=today)
            score = priority_weights.get(task.priority, 10)
            urgency_tag = 'normal'

            if overdue:
                score += 50
                urgency_tag = 'overdue'
            elif (task.deadline and (task.deadline - now).total_seconds() <= 86400) or (
                task.due_date and task.due_date <= today
            ):
                score += 30
                urgency_tag = 'due_soon'
            elif task.due_date and (task.due_date - today).days <= 3:
                score += 15
                urgency_tag = 'upcoming'

            actual_mins = round((task.actual_focused_seconds or 0) / 60.0, 1)
            est_mins = task.estimated_minutes or 30
            remaining_mins = max(10, round(est_mins - actual_mins))
            suggested_blocks = max(1, round(remaining_mins / block_mins))
            sub_prog = compute_progress(list(task.subtasks.all()))

            # Match against latest Weekly Study Plan if available
            matched_slot = None
            subj_name = task.subject.name if task.subject else None
            for day_entry in plan_days:
                if not isinstance(day_entry, dict):
                    continue
                blocks = day_entry.get('blocks') or day_entry.get('slots') or []
                for blk in blocks:
                    if isinstance(blk, dict):
                        blk_subj = str(blk.get('subject') or blk.get('focus') or '').lower()
                        if subj_name and subj_name.lower() in blk_subj:
                            matched_slot = {
                                'day': day_entry.get('day') or day_entry.get('date'),
                                'window': blk.get('time') or blk.get('window') or 'Scheduled Block',
                            }
                            break
                if matched_slot:
                    break

            if urgency_tag == 'overdue':
                reason = (
                    f"ডেডলাইন অতিক্রান্ত — {remaining_mins} মিনিট বাকি ({suggested_blocks}টি {block_mins}-মিনিটের ব্লক)"
                    if lang == 'bn'
                    else f"Overdue — {remaining_mins}m remaining ({suggested_blocks} x {block_mins}m focus blocks)"
                )
            elif urgency_tag == 'due_soon':
                reason = (
                    f"আজ/২৪ ঘণ্টার মধ্যে জমা — অগ্রাধিকার: {task.priority}"
                    if lang == 'bn'
                    else f"Due within 24h — priority: {task.priority}"
                )
            else:
                reason = (
                    f"প্রস্তাবিত {suggested_blocks}টি ফোকাস ব্লক ({block_mins} মি. প্রতিটি)"
                    if lang == 'bn'
                    else f"Recommended {suggested_blocks} focus block(s) of {block_mins}m each"
                )

            recommendations.append({
                'task_id': str(task.id),
                'title': task.title,
                'subject_name': subj_name,
                'priority': task.priority,
                'status': task.status,
                'urgency': urgency_tag,
                'score': score,
                'estimated_minutes': est_mins,
                'actual_focused_minutes': actual_mins,
                'remaining_minutes': remaining_mins,
                'suggested_duration_minutes': min(remaining_mins, block_mins * suggested_blocks),
                'recommended_pomodoro_blocks': suggested_blocks,
                'recommended_block_minutes': block_mins,
                'subtask_progress': sub_prog,
                'weekly_plan_slot': matched_slot,
                'reason': reason,
            })

        recommendations.sort(key=lambda r: (-r['score'], r['remaining_minutes']))

        if not recommendations:
            summary = (
                "আপনার কোনো অসম্পূর্ণ টাস্ক নেই! নতুন টাস্ক যোগ করে পড়াশোনা শুরু করুন।"
                if lang == 'bn'
                else "You have no incomplete tasks. Add a new study task to get personalized recommendations."
            )
        else:
            top = recommendations[0]
            summary = (
                f"প্রথমে '{top['title']}' দিয়ে শুরু করার পরামর্শ দেওয়া হচ্ছে ({top['recommended_pomodoro_blocks']}x{block_mins} মিনিট ব্লক)।"
                if lang == 'bn'
                else f"Start with '{top['title']}' ({top['recommended_pomodoro_blocks']} x {block_mins}m focus blocks)."
            )

        return Response({
            'incomplete_count': len(recommendations),
            'recommended_block_minutes': block_mins,
            'has_weekly_plan': bool(latest_plan),
            'summary': summary,
            'recommendations': recommendations[:10],
        })
