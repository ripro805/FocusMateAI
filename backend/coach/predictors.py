"""
FocusMate AI - Rule-Based Predictors
Fatigue onset prediction and adaptive Pomodoro optimization from historical timeline buckets.
Pure algorithms — zero external LLM calls.
"""

from datetime import timedelta
from statistics import median
from django.utils import timezone


def round_to_5(val: float) -> int:
    """Rounds a number to the nearest multiple of 5."""
    return int(round(val / 5.0) * 5)


def clamp(val: int, min_val: int, max_val: int) -> int:
    """Clamps an integer between min_val and max_val."""
    return max(min_val, min(max_val, val))


def analyze_session_fatigue_onset(timeline_str: str) -> float | None:
    """
    Analyzes a single session's 10-second bucket timeline string ('FRDZA').
    Returns the minute when fatigue onset occurs, or None if focus remains steady.

    Methodology:
    - Bin buckets into 5-minute segments (30 characters per bin).
    - Session must have at least 6 bins (30 minutes).
    - Compute baseline focus rate from first 15 minutes (bins 0, 1, 2).
    - Detect the first bin where 3-bin moving average drops >= 15 percentage points below baseline.
    """
    if not timeline_str or len(timeline_str) < 180:  # 180 buckets = 30 minutes
        return None

    bin_size = 30  # 30 * 10s = 300s = 5 minutes
    num_bins = len(timeline_str) // bin_size
    if num_bins < 6:
        return None

    bin_rates = []
    for b in range(num_bins):
        segment = timeline_str[b * bin_size : (b + 1) * bin_size]
        focused_count = segment.count('F') + segment.count('R')
        rate = (focused_count / len(segment)) * 100.0
        bin_rates.append(rate)

    # Baseline focus rate from first 15 mins (bins 0, 1, 2)
    baseline = (bin_rates[0] + bin_rates[1] + bin_rates[2]) / 3.0

    # If baseline is already very low, we can't reliably detect a 15-pt drop
    if baseline < 40.0:
        return None

    # Calculate 3-bin moving average starting from bin 2
    for i in range(2, num_bins):
        moving_avg = (bin_rates[i - 2] + bin_rates[i - 1] + bin_rates[i]) / 3.0
        if moving_avg <= (baseline - 15.0):
            # Fatigue onset occurred around the start of this decline
            onset_minute = (i + 1) * 5
            return float(onset_minute)

    return None


def calculate_user_fatigue_onset(user) -> dict:
    """
    Computes user's personalized fatigue onset across sessions >= 30m in the last 60 days.
    Requires >= 6 qualifying sessions across >= 4 distinct days.
    """
    from studies.models import StudySession

    cutoff_date = timezone.now() - timedelta(days=60)
    sessions = (
        StudySession.objects.filter(
            user=user,
            started_at__gte=cutoff_date,
            duration_seconds__gte=1800,  # >= 30 min
        )
        .only('started_at', 'timeline', 'duration_seconds')
        .order_by('-started_at')
    )

    qualifying_onsets = []
    distinct_days = set()

    for s in sessions:
        if s.timeline and len(s.timeline) >= 180:
            distinct_days.add(s.started_at.date())
            onset = analyze_session_fatigue_onset(s.timeline)
            if onset is not None:
                qualifying_onsets.append(onset)

    sample_size = len(qualifying_onsets)

    # Data sufficiency rule: >= 6 qualifying drops and >= 4 distinct study days
    if sample_size < 6 or len(distinct_days) < 4:
        return {
            'fatigue_onset_minutes': None,
            'confidence': 'low',
            'reason': 'NOT_ENOUGH_DATA',
            'sample_size': sample_size,
            'qualifying_days_count': len(distinct_days),
        }

    med_onset = round(median(qualifying_onsets), 1)

    confidence = 'high' if sample_size >= 12 and len(distinct_days) >= 8 else 'medium'

    return {
        'fatigue_onset_minutes': med_onset,
        'confidence': confidence,
        'reason': 'DATA_SUFFICIENT',
        'sample_size': sample_size,
        'qualifying_days_count': len(distinct_days),
    }


def suggest_adaptive_pomodoro(user) -> dict:
    """
    Suggests personalized Pomodoro focus and break lengths.
    Rule:
    - If fatigue onset is available: focus = clamp(round_to_5(0.85 * fatigue_onset), 15, 50).
    - Break = 10 if focus >= 45 else 5.
    - If not available, uses standard 25/5 default.
    - Never suggests > 50 minutes.
    """
    onset_data = calculate_user_fatigue_onset(user)
    onset_mins = onset_data.get('fatigue_onset_minutes')

    if onset_mins is not None:
        target_focus = clamp(round_to_5(0.85 * onset_mins), 15, 50)
        target_break = 10 if target_focus >= 45 else 5
        return {
            'focus_minutes': target_focus,
            'break_minutes': target_break,
            'reason': 'FATIGUE_ONSET_ADAPTIVE',
            'fatigue_onset_minutes': onset_mins,
            'confidence': onset_data['confidence'],
            'sample_size': onset_data['sample_size'],
        }

    # Fallback to standard 25/5
    return {
        'focus_minutes': 25,
        'break_minutes': 5,
        'reason': 'SWEET_SPOT_DEFAULT',
        'fatigue_onset_minutes': None,
        'confidence': 'low',
        'sample_size': onset_data.get('sample_size', 0),
    }


def get_break_nudge_minute(user) -> int | None:
    """
    Returns the minute mark into a session when a gentle break nudge should appear.
    """
    onset_data = calculate_user_fatigue_onset(user)
    onset_mins = onset_data.get('fatigue_onset_minutes')
    if onset_mins and onset_mins >= 20:
        return int(round(onset_mins))
    return None
