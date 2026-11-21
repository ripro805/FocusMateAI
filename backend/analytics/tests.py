"""
FocusMate AI - Analytics Test Suite
Comprehensive unit and API integration tests for Module 4 analytics,
covering parity fixture verification, timezone day-boundary splits, weighted vs naive scores,
query counts, cross-user isolation, and all rule-based insights.
"""
import json
import os
import uuid
from datetime import datetime, timedelta, time
from zoneinfo import ZoneInfo

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from studies.models import Subject, StudySession, SessionEvent
from .services import AnalyticsService
from .utils import (
    get_user_timezone,
    decode_timeline_segments,
    extract_timeline_moments,
    calculate_quantiles,
    get_heatmap_level,
)
from .insights import generate_insights

User = get_user_model()


class AnalyticsServiceAndParityTests(APITestCase):
    def setUp(self):
        self.tz = ZoneInfo("Asia/Dhaka")
        self.user = User.objects.create_user(email="test.analytics@focusmate.local", password="Password123!")
        self.user.profile.timezone = "Asia/Dhaka"
        self.user.profile.daily_goal_minutes = 60
        self.user.profile.save()

        # Other user for cross-user isolation tests
        self.other_user = User.objects.create_user(email="other.user@focusmate.local", password="Password123!")
        self.other_user.profile.timezone = "Asia/Dhaka"
        self.other_user.profile.save()

        # Subject setup
        self.subject_physics = Subject.objects.create(user=self.user, name="Physics", color="#3B82F6")
        self.subject_math = Subject.objects.create(user=self.user, name="Math", color="#F59E0B")
        self.subject_bio = Subject.objects.create(user=self.user, name="Biology", color="#EC4899")

        # Load Parity Fixture
        fixture_path = os.path.join(os.path.dirname(__file__), "fixtures", "analytics_parity_fixture.json")
        with open(fixture_path, "r", encoding="utf-8") as f:
            self.fixture_data = json.load(f)

    def _seed_parity_fixture_into_db(self):
        """
        Populates the test database with the exact sessions from the shared parity fixture.
        """
        StudySession.objects.filter(user=self.user).delete()
        sub_lookup = {
            1: self.subject_physics,
            2: self.subject_math,
            3: self.subject_bio,
        }

        for s_data in self.fixture_data["sessions"]:
            subj = sub_lookup.get(s_data["subject"])
            session = StudySession.objects.create(
                id=s_data["client_id"],
                client_id=s_data["client_id"],
                user=self.user,
                subject=subj,
                started_at=datetime.fromisoformat(s_data["started_at"].replace("Z", "+00:00")),
                ended_at=datetime.fromisoformat(s_data["ended_at"].replace("Z", "+00:00")),
                duration_seconds=s_data["duration_seconds"],
                focused_seconds=s_data["focused_seconds"],
                reading_seconds=s_data["reading_seconds"],
                distracted_seconds=s_data["distracted_seconds"],
                drowsy_seconds=s_data["drowsy_seconds"],
                away_seconds=s_data["away_seconds"],
                focus_score=s_data["focus_score"],
                longest_focus_streak_seconds=s_data["longest_focus_streak_seconds"],
                blink_count=s_data["blink_count"],
                yawn_count=s_data["yawn_count"],
                microsleep_count=s_data["microsleep_count"],
                avg_perclos=s_data["avg_perclos"],
                max_perclos=s_data["max_perclos"],
                alerts_level1=s_data["alerts_level1"],
                alerts_level2=s_data["alerts_level2"],
                alerts_level3=s_data["alerts_level3"],
                sensitivity=s_data["sensitivity"],
                gentle_mode=s_data["gentle_mode"],
                calibrated=s_data["calibrated"],
                device_type=s_data["device_type"],
                app_version=s_data["app_version"],
                timeline=s_data["timeline"],
                notes=s_data["notes"],
            )

            for evt in s_data.get("events", []):
                SessionEvent.objects.create(
                    session=session,
                    type=evt["type"],
                    offset_seconds=evt["offset_seconds"],
                    payload=evt.get("payload"),
                )

    def test_parity_overview_and_weighted_focus_score(self):
        """
        Verifies that AnalyticsService produces the exact weighted focus score and metrics
        matching the shared parity fixture expected values.
        """
        self._seed_parity_fixture_into_db()
        service = AnalyticsService(self.user)
        overview = service.get_overview("all")

        exp = self.fixture_data["expected"]["overview"]

        self.assertEqual(overview["total_seconds"], exp["total_seconds"])
        self.assertEqual(overview["focused_seconds"], exp["focused_seconds"])
        self.assertEqual(overview["weighted_focus_score"], exp["weighted_focus_score"])
        self.assertEqual(overview["sessions_count"], exp["sessions_count"])
        self.assertEqual(overview["total_yawns"], exp["total_yawns"])
        self.assertEqual(overview["total_microsleeps"], exp["total_microsleeps"])
        self.assertEqual(overview["days_studied"], exp["days_studied"])

        # Show that weighted score differs from naive average score!
        naive_average = sum(s["focus_score"] for s in self.fixture_data["sessions"]) / len(self.fixture_data["sessions"])
        self.assertAlmostEqual(naive_average, exp["naive_average_score"], delta=0.2)
        self.assertNotEqual(round(naive_average, 1), overview["weighted_focus_score"])
        self.assertLess(overview["weighted_focus_score"], naive_average)

    def test_timezone_midnight_boundary_splitting(self):
        """
        Verifies that a session crossing midnight (e.g. 23:50 to 00:30 Asia/Dhaka)
        correctly distributes buckets into Day 1 (Hour 23) and Day 2 (Hour 0).
        """
        self._seed_parity_fixture_into_db()
        service = AnalyticsService(self.user)
        daily = service.get_daily("all")
        daily_dict = {d["date"]: d for d in daily}

        # 2026-05-12 should receive 600s from Session 4 + 600s from Session 5 = 1200s total
        self.assertIn("2026-05-12", daily_dict)
        self.assertEqual(daily_dict["2026-05-12"]["study_seconds"], 1200)

        # 2026-05-13 should receive 1800s from Session 5 + 900s from Session 6 = 2700s total
        self.assertIn("2026-05-13", daily_dict)
        self.assertEqual(daily_dict["2026-05-13"]["study_seconds"], 2700)

        # Check hourly distribution for hour 23 and hour 0
        hourly_data = service.get_hourly("all")
        hours_map = {h["hour"]: h for h in hourly_data["hourly"]}

        # Hour 23 has 600s study
        self.assertEqual(hours_map[23]["study_seconds"], 600)
        self.assertEqual(hours_map[23]["focused_time"], 600)

        # Hour 0 has 1800s study, 600s focused
        self.assertEqual(hours_map[0]["study_seconds"], 1800)
        self.assertEqual(hours_map[0]["focused_time"], 600)

    def test_state_split_aggregation(self):
        """
        Verifies state split seconds across all sessions.
        """
        self._seed_parity_fixture_into_db()
        service = AnalyticsService(self.user)
        state_split = service.get_state_split("all")

        exp_split = self.fixture_data["expected"]["state_split"]
        self.assertEqual(state_split["focused"], exp_split["focused"])
        self.assertEqual(state_split["reading"], exp_split["reading"])
        self.assertEqual(state_split["distracted"], exp_split["distracted"])
        self.assertEqual(state_split["drowsy"], exp_split["drowsy"])

    def test_minimum_data_rules_and_insights(self):
        """
        Tests insight rules:
        - When sessions < 5: returns NOT_ENOUGH_DATA
        - When data sufficient: evaluates rules accurately
        """
        # Less than 5 sessions
        StudySession.objects.filter(user=self.user).delete()
        res_empty = generate_insights({'sessions_count': 2, 'days_studied': 2})
        self.assertEqual(res_empty[0]['code'], 'NOT_ENOUGH_DATA')

        # Test sweet spot rule
        res_sweet = generate_insights({
            'sessions_count': 6,
            'days_studied': 4,
            'weighted_focus_score': 70.0,
            'duration_buckets': [
                {'bucket': '25-45m', 'sessions_count': 4, 'avg_weighted_score': 88.0},
                {'bucket': '60-90m', 'sessions_count': 2, 'avg_weighted_score': 55.0},
            ]
        })
        codes = [i['code'] for i in res_sweet]
        self.assertIn('SWEET_SPOT_LENGTH', codes)

        # Test long session fatigue rule
        res_fatigue = generate_insights({
            'sessions_count': 6,
            'days_studied': 4,
            'weighted_focus_score': 70.0,
            'session_fatigue': {
                'short_score': 85.0,
                'long_score': 60.0,
            }
        })
        fatigue_codes = [i['code'] for i in res_fatigue]
        self.assertIn('LONG_SESSION_FATIGUE', fatigue_codes)

        # Test sleep warning rule
        res_sleep = generate_insights({
            'sessions_count': 6,
            'days_studied': 4,
            'total_seconds': 7200,
            'total_yawns': 10,
            'total_microsleeps': 3,
        })
        sleep_codes = [i['code'] for i in res_sleep]
        self.assertIn('MICROSLEEP_WARNING', sleep_codes)

    def test_heatmap_quantiles_levels(self):
        """
        Verifies quantile calculation and mapping to levels 0..4.
        """
        vals = [600, 1200, 1800, 2400, 3000, 3600, 4200, 4800]
        q1, q2, q3 = calculate_quantiles(vals)
        self.assertEqual(get_heatmap_level(0, q1, q2, q3), 0)
        self.assertEqual(get_heatmap_level(500, q1, q2, q3), 1)
        self.assertEqual(get_heatmap_level(5000, q1, q2, q3), 4)

    def test_timeline_moments_extraction(self):
        """
        Verifies automatic identification of longest focus run, longest distraction, and first drowsy moment.
        """
        timeline = "FFFFFFFFFFFFRRRRRRRRRRDDDDDDDDDDDDDDDDDDDDZZZZZZZZZZ"
        segments = decode_timeline_segments(timeline, 520)
        events = [{'type': 'yawn', 'offset_seconds': 380}]
        moments = extract_timeline_moments(segments, events)

        self.assertIsNotNone(moments['longest_focus_run'])
        self.assertEqual(moments['longest_focus_run']['seconds'], 220)  # F (120) + R (100) = 220
        self.assertIsNotNone(moments['longest_distraction_run'])
        self.assertEqual(moments['longest_distraction_run']['seconds'], 200)
        self.assertIsNotNone(moments['first_drowsy_moment'])
        self.assertEqual(moments['first_drowsy_moment']['start_offset'], 380)


class AnalyticsAPITests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="api.student@focusmate.local", password="Password123!")
        self.user.profile.daily_goal_minutes = 90
        self.user.profile.save()

        self.other_user = User.objects.create_user(email="api.other@focusmate.local", password="Password123!")

        # JWT Token auth for self.user
        refresh = RefreshToken.for_user(self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {refresh.access_token}")

        # Seed sample sessions for self.user
        now = datetime.now(ZoneInfo("Asia/Dhaka"))
        self.session1 = StudySession.objects.create(
            client_id="22222222-2222-4222-a222-000000000001",
            user=self.user,
            started_at=now - timedelta(days=2),
            ended_at=now - timedelta(days=2) + timedelta(minutes=45),
            duration_seconds=2700,
            focused_seconds=2100,
            reading_seconds=300,
            distracted_seconds=200,
            drowsy_seconds=100,
            timeline="F" * 270,
            focus_score=88.9,
        )

        # Session for other_user
        self.other_session = StudySession.objects.create(
            client_id="33333333-3333-4333-a333-000000000001",
            user=self.other_user,
            started_at=now - timedelta(days=1),
            ended_at=now - timedelta(days=1) + timedelta(minutes=30),
            duration_seconds=1800,
            focused_seconds=1500,
            timeline="F" * 180,
            focus_score=83.3,
        )

    def test_overview_endpoint(self):
        url = reverse('analytics-overview')
        res = self.client.get(url, {'range': '30d'})
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['sessions_count'], 1)
        self.assertEqual(res.data['total_seconds'], 2700)
        self.assertEqual(res.data['weighted_focus_score'], 88.9)

    def test_daily_endpoint(self):
        url = reverse('analytics-daily')
        res = self.client.get(url, {'range': '7d'})
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data), 7)
        # Missing days filled with zeros
        zero_days = [d for d in res.data if d['study_seconds'] == 0]
        self.assertGreater(len(zero_days), 0)

    def test_state_split_endpoint(self):
        url = reverse('analytics-state-split')
        res = self.client.get(url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['focused'], 2100)
        self.assertEqual(res.data['reading'], 300)

    def test_hourly_and_weekday_hour_endpoints(self):
        url_hourly = reverse('analytics-hourly')
        res_h = self.client.get(url_hourly)
        self.assertEqual(res_h.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res_h.data['hourly']), 24)

        url_matrix = reverse('analytics-weekday-hour')
        res_m = self.client.get(url_matrix)
        self.assertEqual(res_m.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res_m.data), 7 * 24)

    def test_heatmap_endpoint(self):
        url = reverse('analytics-heatmap')
        res = self.client.get(url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data['days']), 182)

    def test_session_timeline_and_cross_user_isolation(self):
        # Access own session timeline
        url_own = reverse('analytics-session-timeline', kwargs={'pk': self.session1.id})
        res_own = self.client.get(url_own)
        self.assertEqual(res_own.status_code, status.HTTP_200_OK)
        self.assertEqual(res_own.data['session_id'], str(self.session1.id))
        self.assertIn('segments', res_own.data)
        self.assertIn('moments', res_own.data)

        # Cross-user isolation: Access other user's session timeline MUST return 404
        url_other = reverse('analytics-session-timeline', kwargs={'pk': self.other_session.id})
        res_other = self.client.get(url_other)
        self.assertEqual(res_other.status_code, status.HTTP_404_NOT_FOUND)

    def test_query_count_limits_assert_num_queries(self):
        """
        Verifies that overview and daily queries are tightly bounded and do not N+1.
        """
        url_overview = reverse('analytics-overview')
        with self.assertNumQueries(4):  # 1 auth user, 1 profile, 1 current sessions, 1 previous sessions query
            self.client.get(url_overview)

        url_daily = reverse('analytics-daily')
        with self.assertNumQueries(3):
            self.client.get(url_daily)

    def test_phone_analytics_endpoint(self):
        # Create a session with phone metrics
        tz = ZoneInfo("Asia/Dhaka")
        now = datetime.now(tz)
        StudySession.objects.create(
            client_id='99999999-9999-9999-9999-999999999999',
            user=self.user,
            started_at=now - timedelta(minutes=45),
            ended_at=now,
            duration_seconds=2700,
            focused_seconds=2100,
            distracted_seconds=600,
            phone_seconds=240,
            phone_count=2,
            phone_detection_active_seconds=2700,
            phone_frames_checked=8100,
            phone_visible_idle_seconds=600,
            phone_allowed_seconds=120,
            phone_model_version='efficientdet-lite0-v1',
            focus_score=78.0,
            timeline='F' * 210 + 'D' * 60,
        )

        url = reverse('analytics-phone')
        res = self.client.get(url, {'range': '7d'})
        self.assertEqual(res.status_code, status.HTTP_200_OK)

        self.assertTrue(res.data['has_data'])
        self.assertEqual(res.data['total_phone_seconds'], 240)
        self.assertEqual(res.data['phone_sessions_count'], 1)
        self.assertEqual(len(res.data['hourly']), 24)
        self.assertIn('by_subject', res.data)
        self.assertIn('trend', res.data)

        # Cross-user isolation: other user sees 0 phone sessions
        token_other = str(RefreshToken.for_user(self.other_user).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token_other}')
        res_other = self.client.get(url, {'range': '7d'})
        self.assertEqual(res_other.status_code, status.HTTP_200_OK)
        self.assertEqual(res_other.data['phone_sessions_count'], 0)

    def test_web_analytics_and_insights(self):
        tz = ZoneInfo("Asia/Dhaka")
        now = datetime.now(tz)
        # Create 5 sessions on distinct days to satisfy minimum-data guard for insights
        for i in range(5):
            s_time = now - timedelta(days=i, hours=2)
            StudySession.objects.create(
                client_id=str(uuid.uuid4()) if hasattr(uuid, 'uuid4') else f'88888888-8888-8888-8888-88888888888{i}',
                user=self.user,
                started_at=s_time,
                ended_at=s_time + timedelta(minutes=45),
                duration_seconds=2700,
                focused_seconds=1800,
                reading_seconds=300,
                distracted_seconds=600,
                drowsy_seconds=0,
                away_seconds=0,
                web_tracking_active_seconds=2700,
                web_study_seconds=1500,
                web_mixed_seconds=300,
                web_offtask_seconds=700,
                web_neutral_seconds=100,
                web_outside_seconds=100,
                web_hidden_distraction_seconds=400,
                web_allowed_seconds=60,
                web_tab_switches=50,
                web_offtask_episodes=4,
                web_nudges_shown=3,
                web_nudges_dismissed=2,
                web_counted_as_distracted=True,
                extension_version='1.0.0',
                focus_score=77.8,
                timeline='F' * 180 + 'R' * 30 + 'D' * 60,
            )

        url = reverse('analytics-web')
        res = self.client.get(url, {'range': '30d'})
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertTrue(res.data['has_data'])
        self.assertEqual(res.data['web_sessions_count'], 5)
        self.assertEqual(res.data['total_offtask_seconds'], 3500)
        self.assertIn('categories', res.data)
        self.assertEqual(len(res.data['hourly']), 24)
        self.assertIn('trend', res.data)

        # Overview should include web summary metrics
        overview_url = reverse('analytics-overview')
        res_ov = self.client.get(overview_url, {'range': '30d'})
        self.assertEqual(res_ov.status_code, status.HTTP_200_OK)
        self.assertIn('web_offtask_seconds', res_ov.data)
        self.assertIn('web_hidden_distraction_seconds', res_ov.data)
        self.assertEqual(res_ov.data['sessions_with_web_data'], 5)

        # Insights should evaluate web rules (e.g. WEB_OFFTASK_HIGH or WEB_HIDDEN_DISTRACTION)
        insights_url = reverse('analytics-insights')
        res_ins = self.client.get(insights_url, {'range': '30d'})
        self.assertEqual(res_ins.status_code, status.HTTP_200_OK)
        codes = [ins['code'] for ins in res_ins.data]
        self.assertTrue(any(c in ['WEB_OFFTASK_HIGH', 'WEB_HIDDEN_DISTRACTION', 'WEB_SWITCHING_HIGH'] for c in codes))
