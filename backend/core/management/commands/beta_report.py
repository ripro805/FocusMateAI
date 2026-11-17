import json
from datetime import timedelta
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils import timezone
from studies.models import StudySession
from core.models import ClientError, DetectionFeedback, Feedback

User = get_user_model()


class Command(BaseCommand):
    help = 'Generates aggregated operational beta test report metrics.'

    def handle(self, *args, **options):
        now = timezone.now()
        week_ago = now - timedelta(days=7)

        total_users = User.objects.count()
        verified_users = User.objects.filter(email_verified_at__isnull=False).count()
        active_users_7d = User.objects.filter(last_login__gte=week_ago).count()

        total_sessions = StudySession.objects.count()
        sessions_7d = StudySession.objects.filter(started_at__gte=week_ago).count()

        feedback_count = Feedback.objects.count()
        detection_fb_count = DetectionFeedback.objects.count()
        false_alarms = DetectionFeedback.objects.filter(verdict='false_alarm').count()
        correct_alerts = DetectionFeedback.objects.filter(verdict='correct').count()
        error_count = ClientError.objects.count()

        report = {
            'generated_at': now.isoformat(),
            'users': {
                'total': total_users,
                'verified': verified_users,
                'active_last_7_days': active_users_7d,
            },
            'sessions': {
                'total': total_sessions,
                'last_7_days': sessions_7d,
            },
            'detection_accuracy': {
                'total_feedback_reports': detection_fb_count,
                'correct_alerts': correct_alerts,
                'false_alarms': false_alarms,
                'accuracy_rate': round((correct_alerts / detection_fb_count * 100), 1) if detection_fb_count > 0 else None,
            },
            'client_stability': {
                'unique_errors': error_count,
                'general_feedback_submissions': feedback_count,
            }
        }

        self.stdout.write(json.dumps(report, indent=2))
