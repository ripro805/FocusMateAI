import math

from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from accounts.models import StudentProfile, User
from coach.models import CoachConsent, CoachReport
from gamification.models import GamificationStats
from scheduling.models import ScheduledBlock
from studies.management.commands.seed_demo_data import DEMO_EMAIL_DOMAIN, DEMO_PERSONAS
from studies.models import StudySession, StudyTask, Subject, Subtask, TaskChecklistItem


@override_settings(DEBUG=True)
class DemoDataSeedingTests(TestCase):
    def test_seed_creates_five_isolated_users_with_consistent_data(self):
        call_command("seed_demo_data", days=21)

        demo_users = User.objects.filter(email__endswith=DEMO_EMAIL_DOMAIN)
        self.assertEqual(demo_users.count(), len(DEMO_PERSONAS))

        for persona in DEMO_PERSONAS:
            user = User.objects.get(email=persona["email"])
            self.assertTrue(hasattr(user, "profile"))
            self.assertGreaterEqual(StudentProfile.objects.filter(owner=user).count(), 1)
            self.assertGreaterEqual(Subject.objects.filter(user=user).count(), 4)
            self.assertGreaterEqual(StudyTask.objects.filter(user=user).count(), 5)
            self.assertGreaterEqual(Subtask.objects.filter(task__user=user).count(), 5)
            self.assertGreaterEqual(TaskChecklistItem.objects.filter(task__user=user).count(), 5)
            self.assertGreaterEqual(ScheduledBlock.objects.filter(user=user).count(), 4)
            self.assertTrue(GamificationStats.objects.filter(user=user).exists())
            self.assertTrue(CoachConsent.objects.filter(user=user).exists())
            self.assertGreaterEqual(CoachReport.objects.filter(user=user).count(), 2)

            sessions = StudySession.objects.filter(user=user)
            self.assertGreater(sessions.count(), 10)
            for s in sessions:
                total_split = (
                    s.focused_seconds
                    + s.reading_seconds
                    + s.distracted_seconds
                    + s.drowsy_seconds
                    + s.away_seconds
                )
                self.assertEqual(total_split, s.duration_seconds)
                self.assertEqual(len(s.timeline), math.ceil(s.duration_seconds / 10))
                self.assertTrue(set(s.timeline).issubset({"F", "R", "D", "Z", "A"}))

        alex = User.objects.get(email="alex.morgan@demo.focusmate.local")
        daniel = User.objects.get(email="daniel.smith@demo.focusmate.local")
        alex_avg = sum(s.focus_score for s in alex.sessions.all()) / alex.sessions.count()
        daniel_avg = sum(s.focus_score for s in daniel.sessions.all()) / daniel.sessions.count()
        self.assertGreater(alex_avg, daniel_avg + 15)

        ryan = User.objects.get(email="ryan.cooper@demo.focusmate.local")
        ryan_sessions = list(ryan.sessions.order_by("started_at"))
        mid = len(ryan_sessions) // 2
        early_avg = sum(s.focus_score for s in ryan_sessions[:mid]) / max(1, mid)
        late_avg = sum(s.focus_score for s in ryan_sessions[mid:]) / max(1, len(ryan_sessions) - mid)
        self.assertGreater(late_avg, early_avg)

    def test_seed_is_idempotent(self):
        call_command("seed_demo_data", days=21)
        counts_first = (
            User.objects.filter(email__endswith=DEMO_EMAIL_DOMAIN).count(),
            StudySession.objects.count(),
            StudyTask.objects.count(),
            Subtask.objects.count(),
            TaskChecklistItem.objects.count(),
            ScheduledBlock.objects.count(),
        )

        call_command("seed_demo_data", days=21)
        counts_second = (
            User.objects.filter(email__endswith=DEMO_EMAIL_DOMAIN).count(),
            StudySession.objects.count(),
            StudyTask.objects.count(),
            Subtask.objects.count(),
            TaskChecklistItem.objects.count(),
            ScheduledBlock.objects.count(),
        )
        self.assertEqual(counts_first, counts_second)

    def test_strict_user_data_isolation_via_api(self):
        call_command("seed_demo_data", days=14)
        alex = User.objects.get(email="alex.morgan@demo.focusmate.local")
        sarah = User.objects.get(email="sarah.johnson@demo.focusmate.local")

        client_a = APIClient()
        client_a.force_authenticate(user=alex)
        client_b = APIClient()
        client_b.force_authenticate(user=sarah)

        def _extract_items(payload):
            if isinstance(payload, list):
                return payload
            if isinstance(payload, dict):
                for key in ("results", "sessions", "tasks", "blocks"):
                    if isinstance(payload.get(key), list):
                        return payload[key]
            return []

        for endpoint in ("/api/v1/sessions/", "/api/v1/tasks/", "/api/v1/scheduling/blocks/"):
            resp_a = client_a.get(endpoint)
            resp_b = client_b.get(endpoint)
            self.assertEqual(resp_a.status_code, 200)
            self.assertEqual(resp_b.status_code, 200)
            data_a = _extract_items(resp_a.data)
            data_b = _extract_items(resp_b.data)
            ids_a = {str(item["id"]) for item in data_a}
            ids_b = {str(item["id"]) for item in data_b}
            self.assertTrue(len(ids_a) > 0, f"Expected non-empty list for {endpoint}")
            self.assertTrue(len(ids_b) > 0, f"Expected non-empty list for {endpoint}")
            self.assertTrue(ids_a.isdisjoint(ids_b))

    def test_clear_demo_data_preserves_real_users(self):
        real_user = User.objects.create_user(email="real.student@example.com", password="RealPassword!123")
        real_task = StudyTask.objects.create(user=real_user, title="Real User Task")

        call_command("seed_demo_data", days=14)
        self.assertEqual(User.objects.filter(email__endswith=DEMO_EMAIL_DOMAIN).count(), 5)

        call_command("clear_demo_data")
        self.assertEqual(User.objects.filter(email__endswith=DEMO_EMAIL_DOMAIN).count(), 0)
        self.assertTrue(User.objects.filter(id=real_user.id).exists())
        self.assertTrue(StudyTask.objects.filter(id=real_task.id).exists())

    @override_settings(DEBUG=False)
    def test_production_guard_blocks_when_debug_false(self):
        with self.assertRaises(CommandError):
            call_command("seed_demo_data")
        with self.assertRaises(CommandError):
            call_command("clear_demo_data")
