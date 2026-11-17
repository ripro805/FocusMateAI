"""
FocusMate AI - Gamification Service Layer
Handles transactional awards, ledger upserts, badge persistence, and recomputations.
"""

from typing import Dict, Any, List, Optional
from datetime import datetime, date
from django.db import transaction
from django.utils import timezone
from accounts.models import Profile
from studies.models import StudySession, SessionEvent
from .models import XPLedger, UserBadge, GamificationStats
from .engine import compute_state, get_user_timezone, get_local_date_str


def session_to_dict(s: StudySession) -> Dict[str, Any]:
    """Serializes a StudySession model into a plain dictionary for the pure engine."""
    return {
        'id': str(s.id),
        'client_id': str(s.client_id),
        'started_at': s.started_at,
        'ended_at': s.ended_at,
        'duration_seconds': s.duration_seconds,
        'focused_seconds': s.focused_seconds,
        'distracted_seconds': s.distracted_seconds,
        'drowsy_seconds': s.drowsy_seconds,
        'reading_seconds': s.reading_seconds,
        'away_seconds': s.away_seconds,
        'focus_score': s.focus_score,
        'subject_id': s.subject_id,
        'calibrated': s.calibrated,
        'alerts_level1': s.alerts_level1,
        'alerts_level2': s.alerts_level2,
        'alerts_level3': s.alerts_level3,
        'planned_seconds': s.planned_seconds,
        'ended_early': s.ended_early,
        'pomodoro_index': s.pomodoro_index,
        'pomodoro_run_id': str(s.pomodoro_run_id) if s.pomodoro_run_id else None,
        'breaks_taken': s.breaks_taken,
    }


def event_to_dict(e: SessionEvent) -> Dict[str, Any]:
    """Serializes a SessionEvent model into a plain dictionary for the pure engine."""
    return {
        'id': e.id,
        'session_id': str(e.session_id),
        'type': e.type,
        'offset_seconds': e.offset_seconds,
        'payload': e.payload,
    }


class GamificationService:
    def __init__(self, user):
        self.user = user

    def _get_profile(self):
        try:
            return self.user.profile
        except Profile.DoesNotExist:
            return None

    @transaction.atomic
    def apply_session(self, session: StudySession) -> Dict[str, Any]:
        """
        Processes a newly created or synced session inside a transaction.
        Acquires select_for_update on GamificationStats to prevent race conditions during bulk syncs.
        Returns a rich rewards payload.
        """
        stats, _ = GamificationStats.objects.select_for_update().get_or_create(user=self.user)
        profile = self._get_profile()
        tz = get_user_timezone(profile)

        # Baseline stats before applying
        level_before = stats.level
        streak_before = stats.current_streak
        freezes_before = stats.freezes_available
        existing_badge_codes = set(
            UserBadge.objects.filter(user=self.user).values_list('code', flat=True)
        )
        existing_ledger_keys = set(
            XPLedger.objects.filter(user=self.user).values_list('source_key', flat=True)
        )

        # Fetch all sessions & events for user
        all_sessions = list(StudySession.objects.filter(user=self.user).order_by('ended_at'))
        all_events = list(SessionEvent.objects.filter(session__user=self.user))

        sessions_dict = [session_to_dict(s) for s in all_sessions]
        events_dict = [event_to_dict(e) for e in all_events]

        today_d = datetime.now(tz).date()
        computed = compute_state(sessions_dict, events_dict, profile, today_date=today_d)

        # Identify newly earned ledger entries
        new_ledger_objects = []
        session_specific_rewards = []
        s_id = str(session.id)

        for row in computed['ledger_rows']:
            key = row['source_key']
            if key not in existing_ledger_keys:
                ledger_obj = XPLedger(
                    user=self.user,
                    source_type=row['source_type'],
                    source_key=row['source_key'],
                    amount=row['amount'],
                    awarded_for_date=row['awarded_for_date'],
                    capped=row['capped'],
                    meta=row['meta'],
                )
                new_ledger_objects.append(ledger_obj)

                # Track if this award is directly attributable to the session or session's day
                if (row['source_key'] == s_id or 
                    row['source_key'] == f"pomodoro:{s_id}" or
                    str(row['awarded_for_date']) == get_local_date_str(session.ended_at, tz)):
                    session_specific_rewards.append({
                        'type': row['source_type'],
                        'amount': row['amount'],
                        'capped': row['capped'],
                    })

        if new_ledger_objects:
            XPLedger.objects.bulk_create(new_ledger_objects, ignore_conflicts=True)

        # Identify newly earned badges
        new_badge_codes = []
        new_badge_objects = []
        for b in computed['badges']:
            if b['earned'] and b['code'] not in existing_badge_codes:
                new_badge_codes.append(b['code'])
                new_badge_objects.append(UserBadge(
                    user=self.user,
                    code=b['code'],
                    session=session if b.get('awarded_session_id') == s_id else None
                ))

        if new_badge_objects:
            UserBadge.objects.bulk_create(new_badge_objects, ignore_conflicts=True)

        # Update cached stats
        stats.total_xp = computed['total_xp']
        stats.level = computed['level_info']['level']
        stats.current_streak = computed['streak_info']['current_streak']
        stats.longest_streak = computed['streak_info']['longest_streak']
        stats.freezes_available = computed['streak_info']['freezes_available']
        if computed['streak_info']['last_qualifying_date']:
            stats.last_qualifying_date = date.fromisoformat(computed['streak_info']['last_qualifying_date'])
        stats.save()

        # Quests completed today
        quests_completed = [
            q['code'] for q in computed['today_quests'] if q['completed']
        ]

        total_awarded = sum(r['amount'] for r in session_specific_rewards)

        return {
            'xp_awarded': session_specific_rewards,
            'total_xp_awarded': total_awarded,
            'level_before': level_before,
            'level_after': stats.level,
            'leveled_up': stats.level > level_before,
            'new_badges': new_badge_codes,
            'streak': {
                'before': streak_before,
                'after': stats.current_streak,
            },
            'freezes_earned': max(0, stats.freezes_available - freezes_before),
            'quests_completed': quests_completed,
        }

    @transaction.atomic
    def recompute_user(self) -> Dict[str, Any]:
        """
        Recomputes all XP ledger rows, stats, and badges from scratch.
        Ensures strict idempotency.
        """
        stats, _ = GamificationStats.objects.select_for_update().get_or_create(user=self.user)
        profile = self._get_profile()
        tz = get_user_timezone(profile)

        all_sessions = list(StudySession.objects.filter(user=self.user).order_by('ended_at'))
        all_events = list(SessionEvent.objects.filter(session__user=self.user))

        sessions_dict = [session_to_dict(s) for s in all_sessions]
        events_dict = [event_to_dict(e) for e in all_events]

        today_d = datetime.now(tz).date()
        computed = compute_state(sessions_dict, events_dict, profile, today_date=today_d)

        # Upsert ledger rows
        existing_keys = set(
            XPLedger.objects.filter(user=self.user).values_list('source_key', flat=True)
        )
        new_ledger_rows = [
            XPLedger(
                user=self.user,
                source_type=r['source_type'],
                source_key=r['source_key'],
                amount=r['amount'],
                awarded_for_date=r['awarded_for_date'],
                capped=r['capped'],
                meta=r['meta']
            )
            for r in computed['ledger_rows']
            if r['source_key'] not in existing_keys
        ]
        if new_ledger_rows:
            XPLedger.objects.bulk_create(new_ledger_rows, ignore_conflicts=True)

        # Delete orphan SESSION/POMODORO_BLOCK ledger rows if session was deleted
        active_session_ids = set(str(s['id']) for s in sessions_dict)
        for row in list(XPLedger.objects.filter(user=self.user, source_type__in=['SESSION', 'POMODORO_BLOCK'])):
            s_key = row.source_key.replace('pomodoro:', '')
            if s_key not in active_session_ids:
                row.delete()

        # Badges (earned badges stay)
        existing_badge_codes = set(
            UserBadge.objects.filter(user=self.user).values_list('code', flat=True)
        )
        new_badges = [
            UserBadge(user=self.user, code=b['code'])
            for b in computed['badges']
            if b['earned'] and b['code'] not in existing_badge_codes
        ]
        if new_badges:
            UserBadge.objects.bulk_create(new_badges, ignore_conflicts=True)

        # Refresh stats cache
        stats.total_xp = computed['total_xp']
        stats.level = computed['level_info']['level']
        stats.current_streak = computed['streak_info']['current_streak']
        stats.longest_streak = computed['streak_info']['longest_streak']
        stats.freezes_available = computed['streak_info']['freezes_available']
        if computed['streak_info']['last_qualifying_date']:
            stats.last_qualifying_date = date.fromisoformat(computed['streak_info']['last_qualifying_date'])
        stats.save()

        return computed

    def get_user_dashboard(self) -> Dict[str, Any]:
        """
        Returns full state formatted for GET /api/v1/gamification/me/.
        """
        profile = self._get_profile()
        tz = get_user_timezone(profile)

        # Load all sessions & events
        all_sessions = list(StudySession.objects.filter(user=self.user).order_by('ended_at'))
        all_events = list(SessionEvent.objects.filter(session__user=self.user))

        sessions_dict = [session_to_dict(s) for s in all_sessions]
        events_dict = [event_to_dict(e) for e in all_events]

        today_d = datetime.now(tz).date()
        computed = compute_state(sessions_dict, events_dict, profile, today_date=today_d)

        # Attach awarded_at timestamps from UserBadge table
        earned_badge_map = {
            b.code: b.awarded_at.isoformat()
            for b in UserBadge.objects.filter(user=self.user)
        }

        badges_output = []
        for b in computed['badges']:
            is_earned = b['earned'] or (b['code'] in earned_badge_map)
            badges_output.append({
                'code': b['code'],
                'tier': b['tier'],
                'hidden': b['hidden'] and not is_earned,
                'earned': is_earned,
                'awarded_at': earned_badge_map.get(b['code']),
                'progress': b['progress'],
                'current': b['current'],
                'target': b['target'],
                'xp_reward': b['xp_reward'],
            })

        return {
            'total_xp': computed['total_xp'],
            'level': computed['level_info']['level'],
            'xp_into_level': computed['level_info']['xp_into_level'],
            'xp_for_next_level': computed['level_info']['xp_for_next_level'],
            'progress': computed['level_info']['progress'],
            'streak': {
                'current': computed['streak_info']['current_streak'],
                'longest': computed['streak_info']['longest_streak'],
                'freezes_available': computed['streak_info']['freezes_available'],
                'at_risk': computed['streak_info']['at_risk'],
                'last_qualifying_date': computed['streak_info']['last_qualifying_date'],
                'frozen_days_recent': computed['frozen_days'][-5:],
            },
            'daily_goal': computed['daily_goal_progress'],
            'today_quests': computed['today_quests'],
            'badges': badges_output,
        }
