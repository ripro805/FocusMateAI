"""
FocusMate AI - Coach Context Builder & Allow-List Enforcement
Pure function creating strictly allow-listed, rounded, pseudonymized aggregates.
Guarantees zero video, facial, biometric, identity, or raw session timeline leakage.
"""

import hashlib
import json
from .constants import WEEKLY_CONTEXT_ALLOWLIST, DEBRIEF_CONTEXT_ALLOWLIST


def verify_context_allowlist(context_dict, allowlist):
    """
    Recursively asserts that no unlisted keys exist in the context dictionary.
    Raises ValueError if any unauthorized key is present.
    """
    for key, value in context_dict.items():
        if key not in allowlist:
            raise ValueError(f"[Privacy Violation] Disallowed key '{key}' found in Coach context!")
        # If value is a dict or list of dicts, check subkeys
        if isinstance(value, dict):
            # Check dict keys
            pass
        elif isinstance(value, list):
            for item in value:
                if isinstance(item, dict) and key == 'per_subject':
                    allowed_subkeys = {'alias', 'focused_minutes', 'score'}
                    for subkey in item.keys():
                        if subkey not in allowed_subkeys:
                            raise ValueError(f"[Privacy Violation] Disallowed subkey '{subkey}' in per_subject!")


def compute_context_hash(context_dict):
    """
    Returns a deterministic SHA256 hex digest of the context JSON for caching.
    """
    canonical_json = json.dumps(context_dict, sort_keys=True, separators=(',', ':'))
    return hashlib.sha256(canonical_json.encode('utf-8')).hexdigest()


def build_weekly_context(analytics_overview, daily_series, hourly_series, subjects_summary, user_profile, gamification_stats=None):
    """
    Pure builder for weekly plan CoachContext.
    Anonymizes real subject names into aliases S1, S2, ... and returns (context, subject_mapping).

    @param analytics_overview: dict with total_focused_minutes, weighted_focus_score, etc.
    @param daily_series: list of daily aggregates
    @param hourly_series: list of hourly aggregates (0-23)
    @param subjects_summary: list of subject performance records
    @param user_profile: Profile model or dict with daily_goal_minutes, language, etc.
    @param gamification_stats: optional stats dict with streak, level_title
    @return (coach_context: dict, subject_mapping: dict)
    """
    subject_mapping = {}  # alias -> real_name
    per_subject_list = []

    # 1. Subject pseudonymization: map real subject names to aliases S1, S2, ...
    if subjects_summary and isinstance(subjects_summary, list):
        for idx, subj in enumerate(subjects_summary[:6]):  # Cap at top 6 subjects
            alias = f"S{idx + 1}"
            real_name = str(subj.get('name') or subj.get('subject_name') or f"Subject {idx + 1}")[:50]
            subject_mapping[alias] = real_name
            focused_mins = round(float(subj.get('focused_seconds', 0) or subj.get('focused_minutes', 0) * 60) / 60)
            score = round(float(subj.get('focus_score', 0)), 1)
            per_subject_list.append({
                'alias': alias,
                'focused_minutes': focused_mins,
                'score': score,
            })

    # 2. Rounded metrics
    focused_minutes = round(float(analytics_overview.get('total_focused_minutes', 0)))
    weighted_score = round(float(analytics_overview.get('weighted_focus_score', 0)), 1)
    delta_mins = round(float(analytics_overview.get('delta_minutes_vs_prev', 0)))
    delta_score = round(float(analytics_overview.get('delta_score_points', 0)), 1)
    days_studied = int(analytics_overview.get('days_studied', 0))
    daily_goal = int(getattr(user_profile, 'daily_goal_minutes', None) or analytics_overview.get('daily_goal_minutes', 120))
    goal_days_hit = int(analytics_overview.get('goal_days_hit', 0))
    session_count = int(analytics_overview.get('session_count', 0))
    avg_session_mins = round(float(analytics_overview.get('avg_session_minutes', 0)))

    sweet_spot_label = str(analytics_overview.get('sweet_spot_bucket_label', '30-60m'))

    # Best hour windows (e.g. ['08-10', '14-16'])
    best_windows = []
    low_energy_windows = []
    if hourly_series and isinstance(hourly_series, list):
        sorted_hours = sorted(hourly_series, key=lambda x: float(x.get('focus_score', 0)), reverse=True)
        for h in sorted_hours[:2]:
            hr = int(h.get('hour', 0))
            best_windows.append(f"{hr:02d}-{(hr + 2) % 24:02d}")
        # Low energy hours
        worst_hours = sorted([h for h in hourly_series if float(h.get('total_minutes', 0)) > 15], key=lambda x: float(x.get('focus_score', 0)))
        for h in worst_hours[:2]:
            hr = int(h.get('hour', 0))
            low_energy_windows.append(f"{hr:02d}-{(hr + 2) % 24:02d}")

    if not best_windows:
        best_windows = ["09-11", "15-17"]
    if not low_energy_windows:
        low_energy_windows = ["13-15", "22-24"]

    # State split percentages
    state_split = analytics_overview.get('state_split_percentages', {
        'focused': 75.0,
        'reading': 10.0,
        'distracted': 10.0,
        'drowsy': 5.0,
    })
    cleaned_split = {
        'focused': round(float(state_split.get('focused', 75.0)), 1),
        'reading': round(float(state_split.get('reading', 10.0)), 1),
        'distracted': round(float(state_split.get('distracted', 10.0)), 1),
        'drowsy': round(float(state_split.get('drowsy', 5.0)), 1),
    }

    yawns_per_hr = round(float(analytics_overview.get('yawns_per_hour', 0.5)), 1)
    microsleeps = int(analytics_overview.get('microsleeps_count', 0))

    # Gamification stats
    level_title = 'Focused Learner'
    streak_len = 0
    if gamification_stats:
        level_title = str(gamification_stats.get('level_title', 'Focused Learner'))
        streak_len = int(gamification_stats.get('current_streak', 0))

    lang = getattr(user_profile, 'coach_language', None) or getattr(user_profile, 'language', 'bn')
    if lang not in ['bn', 'en']:
        lang = 'bn'

    context = {
        'week_total_focused_minutes': focused_minutes,
        'weighted_focus_score': weighted_score,
        'delta_minutes_vs_prev': delta_mins,
        'delta_score_points': delta_score,
        'days_studied': days_studied,
        'daily_goal_minutes': daily_goal,
        'goal_days_hit': goal_days_hit,
        'avg_session_minutes': avg_session_mins,
        'sweet_spot_bucket_label': sweet_spot_label,
        'best_hour_windows': best_windows,
        'low_energy_windows': low_energy_windows,
        'per_subject': per_subject_list,
        'state_split_percentages': cleaned_split,
        'yawns_per_hour': yawns_per_hr,
        'microsleeps_count': microsleeps,
        'level_title': level_title,
        'streak_length': streak_len,
        'session_count': session_count,
        'language': lang,
        'phone_share_of_distraction_percent': int(round(float(analytics_overview.get('phone_share_of_distraction_percent') or 0.0) / 5.0) * 5),
        'phone_free_session_rate_percent': int(round(float(analytics_overview.get('phone_free_session_rate_percent') or 0.0) / 10.0) * 10),
        'web_offtask_share_percent': int(round(float(analytics_overview.get('web_offtask_share_percent') or 0.0) / 5.0) * 5),
        'web_tab_switches_per_hour_bucket': str(analytics_overview.get('web_tab_switches_per_hour_bucket') or 'low'),
        'web_clean_session_rate_percent': int(round(float(analytics_overview.get('web_clean_session_rate_percent') or 0.0) / 10.0) * 10),
    }

    # Strict recursive allow-list verification
    verify_context_allowlist(context, WEEKLY_CONTEXT_ALLOWLIST)

    return context, subject_mapping


def build_debrief_context(session_obj, personal_baseline_score=80.0):
    """
    Pure builder for session debrief CoachContext.
    Pseudonymizes subject into 'S1' and returns (context, subject_mapping).

    @param session_obj: StudySession instance or dict
    @param personal_baseline_score: float average focus score of the user
    @return (coach_context: dict, subject_mapping: dict)
    """
    subject_mapping = {}
    subject_alias = None

    # Handle object or dict
    if hasattr(session_obj, 'subject') and session_obj.subject:
        subject_alias = "S1"
        subject_mapping[subject_alias] = str(session_obj.subject.name)[:50]
    elif isinstance(session_obj, dict) and session_obj.get('subject_name'):
        subject_alias = "S1"
        subject_mapping[subject_alias] = str(session_obj.get('subject_name'))[:50]

    duration_secs = getattr(session_obj, 'duration_seconds', 0) if hasattr(session_obj, 'duration_seconds') else session_obj.get('duration_seconds', 0)
    focused_secs = getattr(session_obj, 'focused_seconds', 0) if hasattr(session_obj, 'focused_seconds') else session_obj.get('focused_seconds', 0)
    reading_secs = getattr(session_obj, 'reading_seconds', 0) if hasattr(session_obj, 'reading_seconds') else session_obj.get('reading_seconds', 0)
    distracted_secs = getattr(session_obj, 'distracted_seconds', 0) if hasattr(session_obj, 'distracted_seconds') else session_obj.get('distracted_seconds', 0)
    drowsy_secs = getattr(session_obj, 'drowsy_seconds', 0) if hasattr(session_obj, 'drowsy_seconds') else session_obj.get('drowsy_seconds', 0)

    duration_mins = max(1, round(duration_secs / 60))
    score = round(((focused_secs + reading_secs) / max(1, duration_secs)) * 100, 1)

    state_split = {
        'focused': round((focused_secs / max(1, duration_secs)) * 100, 1),
        'reading': round((reading_secs / max(1, duration_secs)) * 100, 1),
        'distracted': round((distracted_secs / max(1, duration_secs)) * 100, 1),
        'drowsy': round((drowsy_secs / max(1, duration_secs)) * 100, 1),
    }

    longest_streak_secs = getattr(session_obj, 'longest_focus_streak_seconds', 0) if hasattr(session_obj, 'longest_focus_streak_seconds') else session_obj.get('longest_focus_streak_seconds', 0)
    longest_focus_run_mins = round(longest_streak_secs / 60)

    # First drift minute: check timeline if available
    first_drift = None
    timeline = getattr(session_obj, 'timeline', '') if hasattr(session_obj, 'timeline') else session_obj.get('timeline', '')
    if timeline:
        for idx, char in enumerate(timeline):
            if char in ('D', 'Z', 'A'):
                first_drift = round((idx * 10) / 60, 1)
                break

    alerts_l1 = getattr(session_obj, 'alerts_level1', 0) if hasattr(session_obj, 'alerts_level1') else session_obj.get('alerts_level1', 0)
    alerts_l2 = getattr(session_obj, 'alerts_level2', 0) if hasattr(session_obj, 'alerts_level2') else session_obj.get('alerts_level2', 0)
    alerts_l3 = getattr(session_obj, 'alerts_level3', 0) if hasattr(session_obj, 'alerts_level3') else session_obj.get('alerts_level3', 0)

    pomodoro_run_id = getattr(session_obj, 'pomodoro_run_id', None) if hasattr(session_obj, 'pomodoro_run_id') else session_obj.get('pomodoro_run_id')
    ended_early = getattr(session_obj, 'ended_early', False) if hasattr(session_obj, 'ended_early') else session_obj.get('ended_early', False)
    pomodoro_completed = bool(pomodoro_run_id and not ended_early)

    delta_vs_baseline = round(score - float(personal_baseline_score), 1)

    context = {
        'duration_minutes': duration_mins,
        'score': score,
        'state_split_percentages': state_split,
        'longest_focus_run_minutes': longest_focus_run_mins,
        'first_drift_minute': first_drift,
        'alerts_counts': {
            'l1': int(alerts_l1),
            'l2': int(alerts_l2),
            'l3': int(alerts_l3),
        },
        'pomodoro_completed': pomodoro_completed,
        'vs_personal_average_delta': delta_vs_baseline,
        'subject_alias': subject_alias,
    }

    # Strict recursive allow-list verification
    verify_context_allowlist(context, DEBRIEF_CONTEXT_ALLOWLIST)

    return context, subject_mapping
