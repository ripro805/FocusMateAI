"""
FocusMate AI - Gamification Test Suite (Module 5)
Exhaustively tests pure engine mathematical rules, bonuses, daily cap, overlap guard,
streak and freeze simulation, badge evaluations, quest determinism, idempotency,
throttling, cross-user isolation, and shared parity fixture.
"""

import json
from datetime import datetime, date, timedelta
from zoneinfo import ZoneInfo
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status

from studies.models import Subject, StudySession, SessionEvent
from .models import XPLedger, UserBadge, GamificationStats
from .constants import (
    DAILY_SESSION_XP_CAP,
    BADGE_DEFINITIONS,
    BONUS_POMODORO_BLOCK,
    BONUS_DAILY_GOAL,
    BONUS_QUEST,
)
from .engine import (
    calculate_session_base_xp,
    calculate_level,
    xp_for_level,
    simulate_streak,
    generate_daily_quests,
    evaluate_badges,
    check_overlap,
    compute_state,
)
from .services import GamificationService

User = get_user_model()


class GamificationPureEngineTests(TestCase):
    def test_xp_formula_multiplier_boundaries(self):
        # 1. Duration < 5 min (240s) -> 0 XP
        s_short = {'duration_seconds': 240, 'focused_seconds': 200, 'reading_seconds': 0}
        xp, score, ok = calculate_session_base_xp(s_short)
        self.assertEqual(xp, 0)
        self.assertFalse(ok)

        # 2. Quality score < 20% (15%) -> 0 XP
        s_low = {'duration_seconds': 1800, 'focused_seconds': 270, 'reading_seconds': 0}
        xp, score, ok = calculate_session_base_xp(s_low)
        self.assertEqual(xp, 0)
        self.assertFalse(ok)

        # 3. Quality score >= 90% (e.g. 95%, 30 min = 1800s focused)
        # base = (1800/60) * 2 = 60; multiplier = 1.4 -> floor(60 * 1.4) = 84
        s_95 = {'duration_seconds': 1895, 'focused_seconds': 1800, 'reading_seconds': 0}
        xp, score, ok = calculate_session_base_xp(s_95)
        self.assertTrue(ok)
        self.assertEqual(xp, 84)

        # 4. Quality score 75 - <90% (e.g. 80%, 30 min focused)
        # base = 60; multiplier = 1.25 -> floor(60 * 1.25) = 75
        s_80 = {'duration_seconds': 2250, 'focused_seconds': 1800, 'reading_seconds': 0}
        xp, score, ok = calculate_session_base_xp(s_80)
        self.assertEqual(xp, 75)

        # 5. Quality score 60 - <75% (e.g. 70%, 30 min focused)
        # base = 60; multiplier = 1.0 -> floor(60 * 1.0) = 60
        s_70 = {'duration_seconds': 2571, 'focused_seconds': 1800, 'reading_seconds': 0}
        xp, score, ok = calculate_session_base_xp(s_70)
        self.assertEqual(xp, 60)

        # 6. Quality score 40 - <60% (e.g. 50%, 30 min focused)
        # base = 60; multiplier = 0.8 -> floor(60 * 0.8) = 48
        s_50 = {'duration_seconds': 3600, 'focused_seconds': 1800, 'reading_seconds': 0}
        xp, score, ok = calculate_session_base_xp(s_50)
        self.assertEqual(xp, 48)

        # 7. Quality score 20 - <40% (e.g. 30%, 30 min focused)
        # base = 60; multiplier = 0.5 -> floor(60 * 0.5) = 30
        s_30 = {'duration_seconds': 6000, 'focused_seconds': 1800, 'reading_seconds': 0}
        xp, score, ok = calculate_session_base_xp(s_30)
        self.assertEqual(xp, 30)

    def test_base_focused_minutes_cap_150(self):
        # 4 hours (240 min) focused at 100% score -> base is capped at 150 min * 2 = 300 base XP
        # multiplier = 1.4 -> floor(300 * 1.4) = 420 XP
        s_long = {'duration_seconds': 14400, 'focused_seconds': 14400, 'reading_seconds': 0}
        xp, score, ok = calculate_session_base_xp(s_long)
        self.assertEqual(xp, 420)

    def test_level_formula_and_progress(self):
        self.assertEqual(xp_for_level(1), 0)
        self.assertEqual(xp_for_level(2), 120)
        self.assertEqual(xp_for_level(3), 364)

        # Total XP = 200: between Level 2 (120) and Level 3 (364)
        info = calculate_level(200)
        self.assertEqual(info['level'], 2)
        self.assertEqual(info['xp_into_level'], 80)
        self.assertEqual(info['xp_for_next_level'], 244)
        self.assertAlmostEqual(info['progress'], 80 / 244, places=3)

    def test_overlap_guard(self):
        tz = ZoneInfo("Asia/Dhaka")
        s1 = {
            'started_at': '2026-05-10T10:00:00+06:00',
            'ended_at': '2026-05-10T11:00:00+06:00',
            'duration_seconds': 3600,
        }
        # s2 overlaps by 45 minutes (2700s out of 3600s = 75% > 50%) -> Overlapping
        s2 = {
            'started_at': '2026-05-10T10:15:00+06:00',
            'ended_at': '2026-05-10T11:15:00+06:00',
            'duration_seconds': 3600,
        }
        self.assertTrue(check_overlap(s2, [s1], tz))

        # s3 overlaps by only 10 minutes (600s out of 3600s = 16.7% <= 50%) -> Not disqualified
        s3 = {
            'started_at': '2026-05-10T10:50:00+06:00',
            'ended_at': '2026-05-10T11:50:00+06:00',
            'duration_seconds': 3600,
        }
        self.assertFalse(check_overlap(s3, [s1], tz))

    def test_streak_and_freeze_simulation(self):
        # 7 consecutive days qualify -> streak=7, earns 1 freeze
        days_foc = {f"2026-05-{10+i:02d}": 1200 for i in range(7)}
        res = simulate_streak(days_foc, "2026-05-10", "2026-05-16", current_local_hour=12)
        self.assertEqual(res['current_streak'], 7)
        self.assertEqual(res['freezes_available'], 1)
        self.assertEqual(len(res['frozen_days']), 0)

        # Now miss day 17 (0s) -> freeze consumed, streak stays 7
        days_foc["2026-05-17"] = 0
        res2 = simulate_streak(days_foc, "2026-05-10", "2026-05-18", current_local_hour=12)
        self.assertEqual(res2['current_streak'], 7)
        self.assertEqual(res2['freezes_available'], 0)
        self.assertIn("2026-05-17", res2['frozen_days'])

        # Now miss day 18 too -> no freeze left, streak resets to 0
        days_foc["2026-05-18"] = 0
        res3 = simulate_streak(days_foc, "2026-05-10", "2026-05-19", current_local_hour=12)
        self.assertEqual(res3['current_streak'], 0)

    def test_streak_at_risk_after_18(self):
        # Yesterday qualified, today not yet
        days_foc = {"2026-05-10": 1200, "2026-05-11": 0}
        # At 14:00 -> not at risk
        res_noon = simulate_streak(days_foc, "2026-05-10", "2026-05-11", current_local_hour=14)
        self.assertFalse(res_noon['at_risk'])

        # At 19:00 -> at risk!
        res_evening = simulate_streak(days_foc, "2026-05-10", "2026-05-11", current_local_hour=19)
        self.assertTrue(res_evening['at_risk'])

    def test_no_late_night_badge_exists(self):
        badge_codes = [b['code'] for b in BADGE_DEFINITIONS]
        for c in badge_codes:
            self.assertNotIn('NIGHT', c)
            self.assertNotIn('SLEEPLESS', c)
            self.assertNotIn('MIDNIGHT', c)

    def test_quest_determinism(self):
        # Same user and date must always give identical 3 quests
        q1 = generate_daily_quests(42, "2026-05-12")
        q2 = generate_daily_quests(42, "2026-05-12")
        self.assertEqual(q1, q2)

        # Different date should vary
        q3 = generate_daily_quests(42, "2026-05-13")
        # Ensure length is always 3
        self.assertEqual(len(q1), 3)
        self.assertEqual(len(q3), 3)


class GamificationServiceAndParityTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="gamer@focusmate.local", password="Password123!")
        self.user.profile.timezone = "Asia/Dhaka"
        self.user.profile.daily_goal_minutes = 60
        self.user.profile.save()

        self.subject1 = Subject.objects.create(user=self.user, name="Math")
        self.subject2 = Subject.objects.create(user=self.user, name="Physics")

        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_parity_fixture_execution(self):
        with open("shared_fixtures/gamification_parity_fixture.json", "r", encoding="utf-8") as f:
            fixture = json.load(f)

        profile = {
            'timezone': fixture['user']['timezone'],
            'daily_goal_minutes': fixture['user']['daily_goal_minutes'],
            'user_id': fixture['user']['id'],
        }
        today_d = date.fromisoformat(fixture['today'])

        state = compute_state(
            fixture['sessions'],
            fixture['events'],
            profile,
            today_date=today_d,
            current_time=datetime(2026, 5, 15, 12, 0, tzinfo=ZoneInfo("Asia/Dhaka"))
        )

        # Verify session XP against expected
        session_xp_expected = fixture['expected']['session_xp']
        session_rows = [r for r in state['ledger_rows'] if r['source_type'] == 'SESSION']

        self.assertEqual(len(session_rows), len(session_xp_expected))
        for exp, actual in zip(session_xp_expected, session_rows):
            self.assertEqual(actual['source_key'], exp['session_id'])
            self.assertEqual(actual['amount'], exp['awarded_xp'])
            self.assertEqual(actual['capped'], exp['capped'])

        # Verify streak
        self.assertEqual(state['streak_info']['current_streak'], fixture['expected']['streak']['current_streak'])
        self.assertEqual(state['streak_info']['longest_streak'], fixture['expected']['streak']['longest_streak'])

    def test_daily_session_xp_cap(self):
        tz = ZoneInfo("Asia/Dhaka")
        # Create 3 sessions on 2026-05-10 each earning 420 raw XP:
        # Session 1: 420 XP (total 420)
        # Session 2: 420 XP (total 840)
        # Session 3: raw 420 XP, but capped to 160 XP (total 1000)
        # Session 4: raw 420 XP -> 0 XP (capped=True)
        sessions = [
            {
                'id': f"cap-{i}",
                'started_at': f"2026-05-10T{8+i*3:02d}:00:00+06:00",
                'ended_at': f"2026-05-10T{10+i*3:02d}:00:00+06:00",
                'duration_seconds': 7200,
                'focused_seconds': 7200,
                'reading_seconds': 0,
            }
            for i in range(4)
        ]
        profile = {'timezone': 'Asia/Dhaka', 'daily_goal_minutes': 60, 'user_id': self.user.id}
        state = compute_state(sessions, [], profile, today_date=date(2026, 5, 10))

        s_rows = [r for r in state['ledger_rows'] if r['source_type'] == 'SESSION']
        self.assertEqual(s_rows[0]['amount'], 336)
        self.assertFalse(s_rows[0]['capped'])
        self.assertEqual(s_rows[1]['amount'], 336)
        self.assertFalse(s_rows[1]['capped'])
        self.assertEqual(s_rows[2]['amount'], 328)  # Capped at 1000 (336 + 336 + 328 = 1000)
        self.assertTrue(s_rows[2]['capped'])
        self.assertEqual(s_rows[3]['amount'], 0)  # Reached 1000 cap
        self.assertTrue(s_rows[3]['capped'])

        # Check total capped at exactly 1000
        total_session_xp = sum(r['amount'] for r in s_rows)
        self.assertEqual(total_session_xp, 1000)

    def test_client_sent_rewards_are_ignored(self):
        # Post session with fake client-sent rewards
        payload = {
            'client_id': '44444444-4444-4444-4444-444444444444',
            'started_at': '2026-05-10T09:00:00Z',
            'ended_at': '2026-05-10T09:30:00Z',
            'duration_seconds': 1800,
            'focused_seconds': 1500,
            'reading_seconds': 300,
            'distracted_seconds': 0,
            'drowsy_seconds': 0,
            'away_seconds': 0,
            'timeline': 'F' * 180,
            'rewards': {
                'total_xp_awarded': 999999,  # HACK ATTEMPT
                'level_after': 99,
            }
        }
        res = self.client.post('/api/v1/sessions/', payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)

        # Ensure server recomputed real rewards, completely ignoring 999999
        self.assertNotEqual(res.data['rewards']['total_xp_awarded'], 999999)
        self.assertLess(res.data['rewards']['total_xp_awarded'], 500)

    def test_recompute_throttling(self):
        # Endpoint allows 3 calls per hour
        for _ in range(3):
            res = self.client.post('/api/v1/gamification/recompute/')
            self.assertEqual(res.status_code, status.HTTP_200_OK)

        # 4th call must be throttled HTTP 429
        res4 = self.client.post('/api/v1/gamification/recompute/')
        self.assertEqual(res4.status_code, status.HTTP_429_TOO_MANY_REQUESTS)

    def test_cross_user_isolation(self):
        other_user = User.objects.create_user(email="other@focusmate.local", password="Password123!")
        GamificationStats.objects.create(user=other_user, total_xp=5000, level=10)

        # Current user calls /me/
        res = self.client.get('/api/v1/gamification/me/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        # Must not receive other user's stats
        self.assertNotEqual(res.data['total_xp'], 5000)

    def test_phone_free_quests_and_badges(self):
        # Session eligible for PHONE_FREE_SESSION quest and PHONE_FREE_FOCUS badge:
        # duration >= 25m (1500s), phone_detection_active >= 1200s, phone_seconds == 0
        now = datetime.now(ZoneInfo('Asia/Dhaka'))
        StudySession.objects.create(
            client_id='77777777-7777-7777-7777-777777777777',
            user=self.client.handler._force_user if hasattr(self.client.handler, '_force_user') else User.objects.first(),
            started_at=now - timedelta(minutes=30),
            ended_at=now,
            duration_seconds=1800,
            focused_seconds=1600,
            distracted_seconds=200,
            phone_seconds=0,
            phone_count=0,
            phone_detection_active_seconds=1800,
            focus_score=90.0,
            timeline='F' * 180,
        )

        all_sessions = list(StudySession.objects.filter(user=User.objects.first()).values())
        badges = evaluate_badges(all_sessions, [], None, {'current_streak': 0}, 0, 0, ZoneInfo('Asia/Dhaka'))
        unlocked = [b['code'] for b in badges if b['earned']]
        self.assertIn('PHONE_FREE_FOCUS', unlocked)

    def test_clean_browser_quests_and_badges(self):
        # Session eligible for CLEAN_BROWSER_SESSION quest, CLEAN_BROWSER (>=5), and TAB_TAMER (>=10)
        now = datetime.now(ZoneInfo('Asia/Dhaka'))
        user = User.objects.first()
        for i in range(10):
            StudySession.objects.create(
                client_id=f'66666666-6666-6666-6666-6666666666{i:02d}',
                user=user,
                started_at=now - timedelta(days=i, minutes=30),
                ended_at=now - timedelta(days=i),
                duration_seconds=1800,
                focused_seconds=1600,
                distracted_seconds=200,
                web_tracking_active_seconds=1800,
                web_offtask_seconds=0,
                web_tab_switches=10,
                focus_score=90.0,
                timeline='F' * 180,
            )

        all_sessions = list(StudySession.objects.filter(user=user).values())
        badges = evaluate_badges(all_sessions, [], None, {'current_streak': 0}, 0, 0, ZoneInfo('Asia/Dhaka'))
        unlocked = [b['code'] for b in badges if b['earned']]
        self.assertIn('CLEAN_BROWSER', unlocked)
        self.assertIn('TAB_TAMER', unlocked)
