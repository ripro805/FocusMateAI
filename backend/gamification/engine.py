"""
FocusMate AI - Pure Gamification Engine
Zero database queries; pure deterministic calculation of XP, levels, streaks, freezes,
daily quests, and badges from session history and user preferences.
Guarantees 100% parity with frontend/src/lib/gamification/index.js.
"""

import math
import hashlib
from datetime import datetime, date, timedelta
from typing import List, Dict, Any, Tuple, Optional
import zoneinfo

from .constants import (
    MIN_SESSION_DURATION_FOR_XP,
    MIN_QUALITY_SCORE_FOR_XP,
    MAX_BASE_FOCUSED_MINUTES,
    BASE_XP_PER_FOCUSED_MINUTE,
    QUALITY_MULTIPLIERS,
    DAILY_SESSION_XP_CAP,
    OVERLAP_DISQUALIFY_THRESHOLD,
    BONUS_POMODORO_BLOCK,
    BONUS_DAILY_GOAL,
    BONUS_QUEST,
    BONUS_STREAK_DAY_MULTIPLIER,
    MAX_STREAK_DAY_BONUS_DAYS,
    TIER_XP,
    MAX_LEVEL,
    LEVEL_EXPONENT,
    LEVEL_BASE_MULTIPLIER,
    STREAK_QUALIFYING_SECONDS,
    STREAK_FREEZE_CADENCE,
    MAX_HELD_FREEZES,
    STREAK_AT_RISK_HOUR,
    QUEST_TYPES,
    BADGE_DEFINITIONS,
)


def get_user_timezone(profile_or_tz: Any) -> zoneinfo.ZoneInfo:
    """Safely extracts ZoneInfo from profile object, string, or returns Asia/Dhaka default."""
    tz_str = 'Asia/Dhaka'
    if isinstance(profile_or_tz, str) and profile_or_tz:
        tz_str = profile_or_tz
    elif hasattr(profile_or_tz, 'timezone') and profile_or_tz.timezone:
        tz_str = profile_or_tz.timezone
    elif isinstance(profile_or_tz, dict) and profile_or_tz.get('timezone'):
        tz_str = profile_or_tz['timezone']

    try:
        return zoneinfo.ZoneInfo(tz_str)
    except Exception:
        return zoneinfo.ZoneInfo('Asia/Dhaka')


def to_local_datetime(dt: Any, tz: zoneinfo.ZoneInfo) -> datetime:
    """Converts a datetime (or ISO string) to the local timezone."""
    if isinstance(dt, str):
        # Parse ISO string
        clean_str = dt.replace('Z', '+00:00')
        parsed = datetime.fromisoformat(clean_str)
        if parsed.tzinfo is None:
            return parsed.replace(tzinfo=tz)
        return parsed.astimezone(tz)
    elif isinstance(dt, datetime):
        if dt.tzinfo is None:
            return dt.replace(tzinfo=tz)
        return dt.astimezone(tz)
    raise ValueError(f"Cannot convert {type(dt)} to local datetime.")


def get_local_date_str(dt: Any, tz: zoneinfo.ZoneInfo) -> str:
    """Returns YYYY-MM-DD for a datetime in the given timezone."""
    loc_dt = to_local_datetime(dt, tz)
    return loc_dt.strftime('%Y-%m-%d')


def xp_for_level(level: int) -> int:
    """Cumulative XP required to reach Level L: round(120 * (L - 1)^1.6)."""
    if level <= 1:
        return 0
    return round(LEVEL_BASE_MULTIPLIER * math.pow(level - 1, LEVEL_EXPONENT))


def calculate_level(total_xp: int) -> Dict[str, Any]:
    """
    Computes level, XP into current level, XP required for next level, and progress (0.0 to 1.0).
    Capped at Level 100.
    """
    if total_xp < 0:
        total_xp = 0

    level = 1
    # Search for highest level where required XP <= total_xp
    for l in range(1, MAX_LEVEL + 1):
        if total_xp >= xp_for_level(l):
            level = l
        else:
            break

    req_current = xp_for_level(level)
    if level >= MAX_LEVEL:
        return {
            'level': MAX_LEVEL,
            'xp_into_level': total_xp - req_current,
            'xp_for_next_level': 0,
            'progress': 1.0,
            'total_xp': total_xp,
        }

    req_next = xp_for_level(level + 1)
    span = req_next - req_current
    into = total_xp - req_current
    progress = round(into / span, 4) if span > 0 else 0.0

    return {
        'level': level,
        'xp_into_level': into,
        'xp_for_next_level': span,
        'progress': min(1.0, max(0.0, progress)),
        'total_xp': total_xp,
    }


def calculate_session_base_xp(session: Dict[str, Any]) -> Tuple[int, float, bool]:
    """
    Computes base XP for a single session according to Module 5 rules:
    - If duration < 5 min (300s) or quality < 20.0: 0 XP.
    - Base = min(focused_minutes, 150) * 2.
    - Quality multiplier:
      >= 90: 1.4, 75-<90: 1.25, 60-<75: 1.0, 40-<60: 0.8, 20-<40: 0.5.
    - Round down (floor) to integer.
    Returns: (raw_xp, quality_score, is_eligible).
    """
    duration = session.get('duration_seconds', 0)
    focused_time = session.get('focused_seconds', 0) + session.get('reading_seconds', 0)
    quality_score = round((focused_time / duration) * 100, 1) if duration > 0 else 0.0

    if duration < MIN_SESSION_DURATION_FOR_XP or quality_score < MIN_QUALITY_SCORE_FOR_XP:
        return 0, quality_score, False

    focused_minutes = focused_time / 60.0
    base = min(focused_minutes, MAX_BASE_FOCUSED_MINUTES) * BASE_XP_PER_FOCUSED_MINUTE

    multiplier = 0.0
    for min_score, mult in QUALITY_MULTIPLIERS:
        if quality_score >= min_score:
            multiplier = mult
            break

    raw_xp = math.floor(base * multiplier)
    return raw_xp, quality_score, True


def check_overlap(target_session: Dict[str, Any], prior_sessions: List[Dict[str, Any]], tz: zoneinfo.ZoneInfo) -> bool:
    """
    Returns True if target_session overlaps any session in prior_sessions by > 50% of its duration.
    """
    t_start = to_local_datetime(target_session['started_at'], tz).timestamp()
    t_end = to_local_datetime(target_session['ended_at'], tz).timestamp()
    t_dur = target_session.get('duration_seconds', t_end - t_start)
    if t_dur <= 0:
        return False

    for prior in prior_sessions:
        p_start = to_local_datetime(prior['started_at'], tz).timestamp()
        p_end = to_local_datetime(prior['ended_at'], tz).timestamp()

        overlap_start = max(t_start, p_start)
        overlap_end = min(t_end, p_end)
        overlap_sec = max(0.0, overlap_end - overlap_start)

        if overlap_sec > (OVERLAP_DISQUALIFY_THRESHOLD * t_dur):
            return True

    return False


def simulate_streak(
    day_focused_seconds: Dict[str, int],
    first_qualifying_date_str: Optional[str],
    today_date_str: str,
    current_local_hour: int = 12
) -> Dict[str, Any]:
    """
    Simulates streak day-by-day from first_qualifying_date_str up to today_date_str.
    Returns:
    {
        'current_streak': int,
        'longest_streak': int,
        'freezes_available': int (0..2),
        'last_qualifying_date': str or None,
        'at_risk': bool,
        'frozen_days': List[str],
        'qualifying_days': List[str]
    }
    """
    if not first_qualifying_date_str:
        return {
            'current_streak': 0,
            'longest_streak': 0,
            'freezes_available': 0,
            'last_qualifying_date': None,
            'at_risk': False,
            'frozen_days': [],
            'qualifying_days': [],
        }

    start_d = date.fromisoformat(first_qualifying_date_str)
    today_d = date.fromisoformat(today_date_str)

    streak = 0
    longest = 0
    freezes = 0
    frozen_days = []
    qualifying_days = []
    last_qualifying = None

    curr_d = start_d
    # Iterate through all days strictly before today
    while curr_d < today_d:
        d_str = curr_d.isoformat()
        foc = day_focused_seconds.get(d_str, 0)
        qualifies = foc >= STREAK_QUALIFYING_SECONDS

        if qualifies:
            streak += 1
            if streak % STREAK_FREEZE_CADENCE == 0:
                freezes = min(MAX_HELD_FREEZES, freezes + 1)
            longest = max(longest, streak)
            qualifying_days.append(d_str)
            last_qualifying = d_str
        else:
            if freezes > 0:
                freezes -= 1
                frozen_days.append(d_str)
                # Streak is preserved, but not incremented
            else:
                streak = 0

        curr_d += timedelta(days=1)

    # Now evaluate today_d
    today_foc = day_focused_seconds.get(today_date_str, 0)
    today_qualifies = today_foc >= STREAK_QUALIFYING_SECONDS
    at_risk = False

    if today_qualifies:
        streak += 1
        if streak % STREAK_FREEZE_CADENCE == 0:
            freezes = min(MAX_HELD_FREEZES, freezes + 1)
        longest = max(longest, streak)
        qualifying_days.append(today_date_str)
        last_qualifying = today_date_str
    else:
        # Today hasn't qualified yet.
        # Streak remains alive from yesterday, but is marked at risk after 18:00
        if streak > 0 and current_local_hour >= STREAK_AT_RISK_HOUR:
            at_risk = True

    return {
        'current_streak': streak,
        'longest_streak': longest,
        'freezes_available': freezes,
        'last_qualifying_date': last_qualifying,
        'at_risk': at_risk,
        'frozen_days': frozen_days,
        'qualifying_days': qualifying_days,
    }


def generate_daily_quests(user_id: Any, date_str: str) -> List[Dict[str, Any]]:
    """
    Deterministically selects 3 quests for a given user and local date.
    Seed = md5(f"{user_id}:{date_str}").
    """
    seed_str = f"{user_id}:{date_str}"
    h = hashlib.md5(seed_str.encode('utf-8')).hexdigest()
    val = int(h, 16)

    # Shuffle quest types deterministically
    shuffled = list(QUEST_TYPES)
    # Fisher-Yates with deterministic random steps
    for i in range(len(shuffled) - 1, 0, -1):
        step_val = (val >> (i * 4)) % (i + 1)
        shuffled[i], shuffled[step_val] = shuffled[step_val], shuffled[i]

    picked = shuffled[:3]
    quests = []

    for idx, q_type in enumerate(picked):
        sub_val = (val >> (idx * 8 + 12)) & 0xFF

        if q_type == 'FOCUS_MINUTES':
            targets = [30, 45, 60]
            target = targets[sub_val % len(targets)]
            quests.append({
                'code': 'FOCUS_MINUTES',
                'param': target,
                'target': target,
                'xp_reward': BONUS_QUEST,
            })
        elif q_type == 'POMODORO_COUNT':
            targets = [2, 3]
            target = targets[sub_val % len(targets)]
            quests.append({
                'code': 'POMODORO_COUNT',
                'param': target,
                'target': target,
                'xp_reward': BONUS_QUEST,
            })
        elif q_type == 'HIGH_QUALITY_SESSION':
            quests.append({
                'code': 'HIGH_QUALITY_SESSION',
                'param': None,
                'target': 1,
                'xp_reward': BONUS_QUEST,
            })
        elif q_type == 'LONG_SESSION':
            quests.append({
                'code': 'LONG_SESSION',
                'param': None,
                'target': 1,
                'xp_reward': BONUS_QUEST,
            })
        elif q_type == 'TAKE_A_BREAK':
            quests.append({
                'code': 'TAKE_A_BREAK',
                'param': None,
                'target': 1,
                'xp_reward': BONUS_QUEST,
            })
        elif q_type == 'CALIBRATED_SESSION':
            quests.append({
                'code': 'CALIBRATED_SESSION',
                'param': None,
                'target': 1,
                'xp_reward': BONUS_QUEST,
            })
        elif q_type == 'PHONE_FREE_SESSION':
            quests.append({
                'code': 'PHONE_FREE_SESSION',
                'param': None,
                'target': 1,
                'xp_reward': BONUS_QUEST,
            })
        elif q_type == 'CLEAN_BROWSER_SESSION':
            quests.append({
                'code': 'CLEAN_BROWSER_SESSION',
                'param': None,
                'target': 1,
                'xp_reward': BONUS_QUEST,
            })

    return quests


def evaluate_daily_quests(
    quests: List[Dict[str, Any]],
    day_sessions: List[Dict[str, Any]],
    day_events: List[Dict[str, Any]]
) -> List[Dict[str, Any]]:
    """Evaluates progress and completion for the 3 daily quests against day's sessions."""
    evaluated = []

    # Aggregates for the day
    total_focused_sec = sum(
        (s.get('focused_seconds', 0) + s.get('reading_seconds', 0)) for s in day_sessions
    )
    focused_mins = total_focused_sec // 60

    completed_pomodoros = sum(
        1 for s in day_sessions
        if s.get('planned_seconds') and not s.get('ended_early') and (
            (s.get('focused_seconds', 0) + s.get('reading_seconds', 0)) / s.get('duration_seconds', 1) * 100 >= 40.0
        )
    )

    high_quality_count = sum(
        1 for s in day_sessions
        if s.get('duration_seconds', 0) >= 1200 and (
            (s.get('focused_seconds', 0) + s.get('reading_seconds', 0)) / s.get('duration_seconds', 1) * 100 >= 80.0
        )
    )

    long_session_count = sum(
        1 for s in day_sessions if s.get('duration_seconds', 0) >= 2400  # 40 min
    )

    breaks_count = sum(
        1 for e in day_events if e.get('type') == 'break_end'
    ) + sum(s.get('breaks_taken', 0) for s in day_sessions)

    calibrated_session_count = sum(
        1 for s in day_sessions if s.get('calibrated')
    )

    phone_free_session_count = sum(
        1 for s in day_sessions
        if s.get('duration_seconds', 0) >= 1200
        and (s.get('phone_detection_active_seconds') or 0) >= s.get('duration_seconds', 0) * 0.9
        and (s.get('phone_seconds') or 0) == 0
    )

    clean_browser_session_count = sum(
        1 for s in day_sessions
        if s.get('duration_seconds', 0) >= 1200
        and (s.get('web_tracking_active_seconds') or 0) >= s.get('duration_seconds', 0) * 0.9
        and (s.get('web_offtask_seconds') or 0) <= 30
    )

    for q in quests:
        q_code = q['code']
        target = q['target']
        current = 0

        if q_code == 'FOCUS_MINUTES':
            current = focused_mins
        elif q_code == 'POMODORO_COUNT':
            current = completed_pomodoros
        elif q_code == 'HIGH_QUALITY_SESSION':
            current = min(target, high_quality_count)
        elif q_code == 'LONG_SESSION':
            current = min(target, long_session_count)
        elif q_code == 'TAKE_A_BREAK':
            current = min(target, breaks_count)
        elif q_code == 'CALIBRATED_SESSION':
            current = min(target, calibrated_session_count)
        elif q_code == 'PHONE_FREE_SESSION':
            current = min(target, phone_free_session_count)
        elif q_code == 'CLEAN_BROWSER_SESSION':
            current = min(target, clean_browser_session_count)

        is_completed = current >= target
        evaluated.append({
            **q,
            'current': current,
            'completed': is_completed,
        })

    return evaluated


def evaluate_badges(
    sessions: List[Dict[str, Any]],
    events: List[Dict[str, Any]],
    profile: Any,
    streak_info: Dict[str, Any],
    goal_hit_days_count: int,
    perfect_days_count: int,
    tz: zoneinfo.ZoneInfo
) -> List[Dict[str, Any]]:
    """Evaluates all 25 badge definitions deterministically against historical data."""
    badges = []

    total_sessions_count = len(sessions)
    total_focused_sec = sum(
        (s.get('focused_seconds', 0) + s.get('reading_seconds', 0)) for s in sessions
    )
    total_focused_hours = total_focused_sec / 3600.0

    # Subjects breakdown
    subject_hours: Dict[Any, float] = {}
    distinct_subjects = set()
    for s in sessions:
        sub = s.get('subject_id') or s.get('subject')
        if sub is not None:
            distinct_subjects.add(sub)
            f_sec = s.get('focused_seconds', 0) + s.get('reading_seconds', 0)
            subject_hours[sub] = subject_hours.get(sub, 0.0) + (f_sec / 3600.0)

    max_subject_hours = max(subject_hours.values()) if subject_hours else 0.0

    # Completed pomodoro blocks
    completed_pomodoro_blocks = [
        s for s in sessions
        if s.get('planned_seconds') and not s.get('ended_early') and (
            (s.get('focused_seconds', 0) + s.get('reading_seconds', 0)) / s.get('duration_seconds', 1) * 100 >= 40.0
        )
    ]

    # Pomodoro blocks per day
    pomodoros_by_day: Dict[str, int] = {}
    for pb in completed_pomodoro_blocks:
        d_str = get_local_date_str(pb['ended_at'], tz)
        pomodoros_by_day[d_str] = pomodoros_by_day.get(d_str, 0) + 1
    max_pomodoros_in_single_day = max(pomodoros_by_day.values()) if pomodoros_by_day else 0

    # Breaks taken
    total_breaks_taken = sum(1 for e in events if e.get('type') == 'break_end') + sum(
        s.get('breaks_taken', 0) for s in sessions
    )

    # Check comeback gap (gap of 3+ consecutive days between sessions)
    has_comeback = False
    if len(sessions) >= 2:
        sorted_d = sorted(list(set(get_local_date_str(s['ended_at'], tz) for s in sessions)))
        for i in range(1, len(sorted_d)):
            d1 = date.fromisoformat(sorted_d[i - 1])
            d2 = date.fromisoformat(sorted_d[i])
            if (d2 - d1).days >= 4:  # At least 3 full missed days in between
                has_comeback = True
                break

    # Calibrated session check
    has_calibrated_session = any(s.get('calibrated') for s in sessions)

    longest_streak = streak_info.get('longest_streak', 0)

    for b in BADGE_DEFINITIONS:
        code = b['code']
        earned = False
        progress = 0.0
        current_val = 0
        target_val = 1
        awarded_session_id = None

        if code == 'FIRST_LIGHT':
            target_val = 1
            current_val = total_sessions_count
            earned = current_val >= target_val
            if earned and sessions:
                awarded_session_id = str(sessions[0].get('id', ''))

        elif code == 'FIRST_DEEP_DIVE':
            target_val = 1
            matching = [
                s for s in sessions
                if s.get('duration_seconds', 0) >= 1500 and (
                    (s.get('focused_seconds', 0) + s.get('reading_seconds', 0)) / s.get('duration_seconds', 1) * 100 >= 70.0
                )
            ]
            current_val = len(matching)
            earned = current_val >= target_val
            if earned:
                awarded_session_id = str(matching[0].get('id', ''))

        elif code == 'STEADY_MIND':
            target_val = 1
            matching = [
                s for s in sessions
                if s.get('duration_seconds', 0) >= 1800 and (
                    (s.get('focused_seconds', 0) + s.get('reading_seconds', 0)) / s.get('duration_seconds', 1) * 100 >= 80.0
                )
            ]
            current_val = len(matching)
            earned = current_val >= target_val
            if earned:
                awarded_session_id = str(matching[0].get('id', ''))

        elif code == 'DEEP_FOCUS':
            target_val = 1
            matching = [
                s for s in sessions
                if s.get('duration_seconds', 0) >= 3600 and (
                    (s.get('focused_seconds', 0) + s.get('reading_seconds', 0)) / s.get('duration_seconds', 1) * 100 >= 85.0
                )
            ]
            current_val = len(matching)
            earned = current_val >= target_val
            if earned:
                awarded_session_id = str(matching[0].get('id', ''))

        elif code == 'IRON_EYES':
            target_val = 1
            matching = [
                s for s in sessions
                if s.get('duration_seconds', 0) >= 1500 and (
                    s.get('alerts_level2', 0) == 0 and s.get('alerts_level3', 0) == 0 and s.get('drowsy_seconds', 0) == 0
                )
            ]
            current_val = len(matching)
            earned = current_val >= target_val
            if earned:
                awarded_session_id = str(matching[0].get('id', ''))

        elif code == 'POMODORO_STARTER':
            target_val = 1
            current_val = len(completed_pomodoro_blocks)
            earned = current_val >= target_val
            if earned:
                awarded_session_id = str(completed_pomodoro_blocks[0].get('id', ''))

        elif code == 'POMODORO_PRO':
            target_val = 4
            current_val = max_pomodoros_in_single_day
            earned = current_val >= target_val

        elif code == 'RESTED_MIND':
            target_val = 5
            current_val = total_breaks_taken
            earned = current_val >= target_val

        elif code == 'STREAK_3':
            target_val = 3
            current_val = longest_streak
            earned = current_val >= target_val

        elif code == 'STREAK_7':
            target_val = 7
            current_val = longest_streak
            earned = current_val >= target_val

        elif code == 'STREAK_14':
            target_val = 14
            current_val = longest_streak
            earned = current_val >= target_val

        elif code == 'STREAK_30':
            target_val = 30
            current_val = longest_streak
            earned = current_val >= target_val

        elif code == 'STREAK_60':
            target_val = 60
            current_val = longest_streak
            earned = current_val >= target_val

        elif code == 'STREAK_100':
            target_val = 100
            current_val = longest_streak
            earned = current_val >= target_val

        elif code == 'GOAL_GETTER':
            target_val = 7
            current_val = goal_hit_days_count
            earned = current_val >= target_val

        elif code == 'HOURS_CLUB_10':
            target_val = 10
            current_val = round(total_focused_hours, 1)
            earned = current_val >= target_val

        elif code == 'HOURS_CLUB_50':
            target_val = 50
            current_val = round(total_focused_hours, 1)
            earned = current_val >= target_val

        elif code == 'HOURS_CLUB_100':
            target_val = 100
            current_val = round(total_focused_hours, 1)
            earned = current_val >= target_val

        elif code == 'HOURS_CLUB_250':
            target_val = 250
            current_val = round(total_focused_hours, 1)
            earned = current_val >= target_val

        elif code == 'SUBJECT_EXPLORER':
            target_val = 3
            current_val = len(distinct_subjects)
            earned = current_val >= target_val

        elif code == 'SUBJECT_MASTER':
            target_val = 20
            current_val = round(max_subject_hours, 1)
            earned = current_val >= target_val

        elif code == 'EARLY_BIRD':
            target_val = 1
            matching = [
                s for s in sessions
                if s.get('duration_seconds', 0) >= 1500 and (
                    (s.get('focused_seconds', 0) + s.get('reading_seconds', 0)) / s.get('duration_seconds', 1) * 100 >= 70.0
                ) and to_local_datetime(s['ended_at'], tz).hour < 9
            ]
            current_val = len(matching)
            earned = current_val >= target_val
            if earned:
                awarded_session_id = str(matching[0].get('id', ''))

        elif code == 'COMEBACK':
            target_val = 1
            current_val = 1 if has_comeback else 0
            earned = has_comeback

        elif code == 'CALIBRATED':
            target_val = 1
            current_val = 1 if has_calibrated_session else 0
            earned = has_calibrated_session

        elif code == 'PERFECT_DAY':
            target_val = 1
            current_val = perfect_days_count
            earned = current_val >= target_val

        elif code == 'PHONE_FREE_FOCUS':
            target_val = 1
            matching = [
                s for s in sessions
                if s.get('duration_seconds', 0) >= 1500 and (
                    (s.get('focused_seconds', 0) + s.get('reading_seconds', 0)) / s.get('duration_seconds', 1) * 100 >= 70.0
                ) and (s.get('phone_detection_active_seconds') or 0) >= s.get('duration_seconds', 0) * 0.9
                and (s.get('phone_seconds') or 0) == 0
            ]
            current_val = len(matching)
            earned = current_val >= target_val
            if earned:
                awarded_session_id = str(matching[0].get('id', ''))

        elif code == 'POCKET_PRO':
            target_val = 10
            matching = [
                s for s in sessions
                if s.get('duration_seconds', 0) >= 1500 and (
                    (s.get('focused_seconds', 0) + s.get('reading_seconds', 0)) / s.get('duration_seconds', 1) * 100 >= 70.0
                ) and (s.get('phone_detection_active_seconds') or 0) >= s.get('duration_seconds', 0) * 0.9
                and (s.get('phone_seconds') or 0) == 0
            ]
            current_val = len(matching)
            earned = current_val >= target_val
            if earned and len(matching) >= 10:
                awarded_session_id = str(matching[9].get('id', ''))

        elif code == 'CLEAN_BROWSER':
            target_val = 1
            matching = [
                s for s in sessions
                if s.get('duration_seconds', 0) >= 1500 and (
                    (s.get('focused_seconds', 0) + s.get('reading_seconds', 0)) / s.get('duration_seconds', 1) * 100 >= 70.0
                ) and (s.get('web_tracking_active_seconds') or 0) >= s.get('duration_seconds', 0) * 0.9
                and (s.get('web_offtask_seconds') or 0) <= 30
            ]
            current_val = len(matching)
            earned = current_val >= target_val
            if earned:
                awarded_session_id = str(matching[0].get('id', ''))

        elif code == 'TAB_TAMER':
            target_val = 10
            matching = [
                s for s in sessions
                if s.get('duration_seconds', 0) >= 1500 and (
                    (s.get('focused_seconds', 0) + s.get('reading_seconds', 0)) / s.get('duration_seconds', 1) * 100 >= 70.0
                ) and (s.get('web_tracking_active_seconds') or 0) >= s.get('duration_seconds', 0) * 0.9
                and (s.get('web_offtask_seconds') or 0) <= 30
            ]
            current_val = len(matching)
            earned = current_val >= target_val
            if earned and len(matching) >= 10:
                awarded_session_id = str(matching[9].get('id', ''))

        progress = min(1.0, max(0.0, current_val / target_val)) if target_val > 0 else (1.0 if earned else 0.0)

        badges.append({
            'code': code,
            'tier': b['tier'],
            'hidden': b['hidden'],
            'earned': earned,
            'progress': round(progress, 4),
            'current': current_val,
            'target': target_val,
            'xp_reward': TIER_XP[b['tier']],
            'awarded_session_id': awarded_session_id,
        })

    return badges


def compute_state(
    sessions: List[Dict[str, Any]],
    events: List[Dict[str, Any]],
    profile: Any,
    today_date: Optional[date] = None,
    current_time: Optional[datetime] = None
) -> Dict[str, Any]:
    """
    Main entry point: deterministically calculates the entire gamification state.
    Returns:
    {
        'ledger_rows': List[Dict], # rows to exist in XPLedger
        'total_xp': int,
        'level_info': Dict,
        'streak_info': Dict,
        'badges': List[Dict],
        'today_quests': List[Dict],
        'frozen_days': List[str],
        'qualifying_days': List[str],
        'daily_goal_progress': Dict,
    }
    """
    tz = get_user_timezone(profile)
    user_id = getattr(profile, 'user_id', None) or (profile.get('user_id') if isinstance(profile, dict) else 1)
    daily_goal_mins = getattr(profile, 'daily_goal_minutes', None) or (
        profile.get('daily_goal_minutes') if isinstance(profile, dict) else 120
    ) or 120

    if today_date is None:
        today_date = datetime.now(tz).date()
    today_str = today_date.isoformat()

    current_hour = current_time.astimezone(tz).hour if current_time else datetime.now(tz).hour

    # Sort sessions by ended_at ascending (then started_at)
    sorted_sessions = sorted(
        sessions,
        key=lambda s: (to_local_datetime(s['ended_at'], tz), to_local_datetime(s['started_at'], tz))
    )

    ledger_rows: List[Dict[str, Any]] = []
    daily_session_xp_acc: Dict[str, int] = {}
    day_focused_sec_acc: Dict[str, int] = {}
    day_study_sec_acc: Dict[str, int] = {}
    day_sessions_map: Dict[str, List[Dict[str, Any]]] = {}

    processed_prior_sessions: List[Dict[str, Any]] = []

    # 1. Process Sessions for base XP and Pomodoro block bonuses
    for s in sorted_sessions:
        s_id = str(s.get('id') or s.get('client_id'))
        local_d_str = get_local_date_str(s['ended_at'], tz)

        # Track daily totals
        foc_sec = s.get('focused_seconds', 0) + s.get('reading_seconds', 0)
        dur_sec = s.get('duration_seconds', 0)
        day_focused_sec_acc[local_d_str] = day_focused_sec_acc.get(local_d_str, 0) + foc_sec
        day_study_sec_acc[local_d_str] = day_study_sec_acc.get(local_d_str, 0) + dur_sec

        if local_d_str not in day_sessions_map:
            day_sessions_map[local_d_str] = []
        day_sessions_map[local_d_str].append(s)

        # Check overlap against earlier sessions
        is_overlapping = check_overlap(s, processed_prior_sessions, tz)
        processed_prior_sessions.append(s)

        raw_xp, quality_score, is_eligible = calculate_session_base_xp(s)

        if is_overlapping:
            # Overlap guard: earns 0 XP
            awarded_xp = 0
            capped = False
        elif not is_eligible:
            awarded_xp = 0
            capped = False
        else:
            # Check 1000 daily session XP cap
            current_day_xp = daily_session_xp_acc.get(local_d_str, 0)
            available_cap = max(0, DAILY_SESSION_XP_CAP - current_day_xp)
            awarded_xp = min(raw_xp, available_cap)
            capped = (awarded_xp < raw_xp)
            daily_session_xp_acc[local_d_str] = current_day_xp + awarded_xp

        ledger_rows.append({
            'source_type': 'SESSION',
            'source_key': s_id,
            'amount': awarded_xp,
            'awarded_for_date': date.fromisoformat(local_d_str),
            'capped': capped,
            'meta': {
                'raw_xp': raw_xp,
                'quality_score': quality_score,
                'is_overlapping': is_overlapping,
            }
        })

        # Pomodoro block bonus
        planned = s.get('planned_seconds')
        ended_early = s.get('ended_early', False)
        # Recompute ended_early sanity check: if duration < planned - 20s
        if planned and dur_sec < (planned - 20):
            ended_early = True

        if planned and not ended_early and quality_score >= 40.0:
            ledger_rows.append({
                'source_type': 'POMODORO_BLOCK',
                'source_key': f"pomodoro:{s_id}",
                'amount': BONUS_POMODORO_BLOCK,
                'awarded_for_date': date.fromisoformat(local_d_str),
                'capped': False,
                'meta': {'planned_seconds': planned, 'pomodoro_index': s.get('pomodoro_index', 1)},
            })

    # 2. Simulate Streak
    first_qualifying_str = None
    sorted_days = sorted(day_focused_sec_acc.keys())
    for d_str in sorted_days:
        if day_focused_sec_acc[d_str] >= STREAK_QUALIFYING_SECONDS:
            first_qualifying_str = d_str
            break

    streak_info = simulate_streak(
        day_focused_sec_acc,
        first_qualifying_str,
        today_str,
        current_local_hour=current_hour
    )

    # 3. Daily Goal & Streak Day bonuses per calendar day
    daily_goal_sec = daily_goal_mins * 60
    goal_hit_days_count = 0
    perfect_days_count = 0

    # For streak bonus tracking during historical day progression
    sim_streak = 0
    sim_freezes = 0
    if first_qualifying_str:
        sim_d = date.fromisoformat(first_qualifying_str)
        t_d = date.fromisoformat(today_str)
        while sim_d <= t_d:
            d_str = sim_d.isoformat()
            foc = day_focused_sec_acc.get(d_str, 0)
            if foc >= STREAK_QUALIFYING_SECONDS:
                sim_streak += 1
                if sim_streak % STREAK_FREEZE_CADENCE == 0:
                    sim_freezes = min(MAX_HELD_FREEZES, sim_freezes + 1)

                # Award STREAK_DAY bonus
                streak_bonus = BONUS_STREAK_DAY_MULTIPLIER * min(sim_streak, MAX_STREAK_DAY_BONUS_DAYS)
                ledger_rows.append({
                    'source_type': 'STREAK_DAY',
                    'source_key': f"streak_day:{d_str}",
                    'amount': streak_bonus,
                    'awarded_for_date': sim_d,
                    'capped': False,
                    'meta': {'streak_length': sim_streak},
                })
            else:
                if sim_d < t_d:
                    if sim_freezes > 0:
                        sim_freezes -= 1
                    else:
                        sim_streak = 0

            sim_d += timedelta(days=1)

    # Evaluate Daily Goal & Daily Quests for all days with sessions
    for d_str, d_sessions in day_sessions_map.items():
        d_study_sec = day_study_sec_acc.get(d_str, 0)
        is_goal_hit = d_study_sec >= daily_goal_sec and daily_goal_sec > 0
        if is_goal_hit:
            goal_hit_days_count += 1
            ledger_rows.append({
                'source_type': 'DAILY_GOAL',
                'source_key': f"daily_goal:{d_str}",
                'amount': BONUS_DAILY_GOAL,
                'awarded_for_date': date.fromisoformat(d_str),
                'capped': False,
                'meta': {'study_seconds': d_study_sec, 'goal_seconds': daily_goal_sec},
            })

        # Evaluate quests for this historical day
        d_events = [e for e in events if e.get('session_id') in [s.get('id') for s in d_sessions]]
        day_quests = generate_daily_quests(user_id, d_str)
        eval_quests = evaluate_daily_quests(day_quests, d_sessions, d_events)

        all_completed = len(eval_quests) > 0 and all(q['completed'] for q in eval_quests)
        if all_completed and is_goal_hit:
            perfect_days_count += 1

        for q in eval_quests:
            if q['completed']:
                ledger_rows.append({
                    'source_type': 'QUEST',
                    'source_key': f"quest:{q['code']}:{d_str}",
                    'amount': BONUS_QUEST,
                    'awarded_for_date': date.fromisoformat(d_str),
                    'capped': False,
                    'meta': {'quest_code': q['code'], 'target': q['target'], 'current': q['current']},
                })

    # 4. Badges Evaluation
    badges = evaluate_badges(
        sorted_sessions,
        events,
        profile,
        streak_info,
        goal_hit_days_count,
        perfect_days_count,
        tz
    )

    for b in badges:
        if b['earned']:
            ledger_rows.append({
                'source_type': 'BADGE',
                'source_key': f"badge:{b['code']}",
                'amount': b['xp_reward'],
                'awarded_for_date': today_date,
                'capped': False,
                'meta': {'code': b['code'], 'tier': b['tier']},
            })

    # 5. Total XP & Level
    total_xp = sum(r['amount'] for r in ledger_rows)
    level_info = calculate_level(total_xp)

    # Today's active quests
    today_sessions = day_sessions_map.get(today_str, [])
    today_events = [e for e in events if e.get('session_id') in [s.get('id') for s in today_sessions]]
    today_quests_raw = generate_daily_quests(user_id, today_str)
    today_quests = evaluate_daily_quests(today_quests_raw, today_sessions, today_events)

    today_study_sec = day_study_sec_acc.get(today_str, 0)
    today_goal_progress = {
        'today_study_seconds': today_study_sec,
        'daily_goal_minutes': daily_goal_mins,
        'percentage': min(100, round((today_study_sec / (daily_goal_mins * 60)) * 100)) if daily_goal_mins > 0 else 0,
        'is_hit': today_study_sec >= daily_goal_sec and daily_goal_sec > 0,
    }

    return {
        'ledger_rows': ledger_rows,
        'total_xp': total_xp,
        'level_info': level_info,
        'streak_info': streak_info,
        'badges': badges,
        'today_quests': today_quests,
        'frozen_days': streak_info['frozen_days'],
        'qualifying_days': streak_info['qualifying_days'],
        'daily_goal_progress': today_goal_progress,
    }
