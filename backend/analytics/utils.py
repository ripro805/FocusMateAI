"""
FocusMate AI - Analytics Utilities
Timezone-aware dates, timeline bucket distribution, and quantile level computations.
"""
import math
from datetime import datetime, timedelta, time
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

STATE_MAP = {
    'F': 'focused',
    'R': 'reading',
    'D': 'distracted',
    'Z': 'drowsy',
    'A': 'away',
}

STATE_COLORS = {
    'focused': '#10B981',    # Emerald 500
    'reading': '#06B6D4',    # Cyan 500
    'distracted': '#F59E0B', # Amber 500
    'drowsy': '#F43F5E',     # Rose 500
    'away': '#64748B',       # Slate 500
}


def get_user_timezone(user) -> ZoneInfo:
    """
    Safely retrieves the user's configured timezone from their Profile.
    Defaults to 'Asia/Dhaka'.
    """
    tz_str = 'Asia/Dhaka'
    if user and hasattr(user, 'profile') and user.profile and user.profile.timezone:
        tz_str = user.profile.timezone

    try:
        return ZoneInfo(tz_str)
    except (ZoneInfoNotFoundError, ValueError):
        return ZoneInfo('Asia/Dhaka')


def parse_date_range(range_str: str, tz: ZoneInfo, ref_dt: datetime = None):
    """
    Parses a range parameter ('7d', '30d', '90d', '365d', 'all') into local start and end datetimes.
    Also computes the immediately preceding period of identical duration for comparison.
    
    Returns:
        (start_dt, end_dt, prev_start_dt, prev_end_dt, days_count)
    """
    if ref_dt is None:
        now_local = datetime.now(tz)
    else:
        now_local = ref_dt.astimezone(tz)

    today_end = datetime.combine(now_local.date(), time.max, tzinfo=tz)

    range_map = {
        '7d': 7,
        '30d': 30,
        '90d': 90,
        '365d': 365,
    }

    if range_str in range_map:
        days = range_map[range_str]
        start_date = now_local.date() - timedelta(days=days - 1)
        start_dt = datetime.combine(start_date, time.min, tzinfo=tz)
        end_dt = today_end

        # Previous period (same length immediately before)
        prev_end_date = start_date - timedelta(days=1)
        prev_start_date = prev_end_date - timedelta(days=days - 1)
        prev_start_dt = datetime.combine(prev_start_date, time.min, tzinfo=tz)
        prev_end_dt = datetime.combine(prev_end_date, time.max, tzinfo=tz)
        return start_dt, end_dt, prev_start_dt, prev_end_dt, days
    else:
        # 'all' or default
        start_dt = None
        end_dt = today_end
        return start_dt, end_dt, None, None, None


def decode_timeline_segments(timeline: str, duration_seconds: int = None):
    """
    Decodes a timeline string (e.g. 'FFFFRRRDDZ') into run-length segments:
    [{ 'state': 'focused', 'start_offset': 0, 'seconds': 40 }, ...]
    """
    if not timeline:
        return []

    segments = []
    current_char = timeline[0]
    count = 0
    start_bucket = 0

    for idx, char in enumerate(timeline):
        if char == current_char:
            count += 1
        else:
            state = STATE_MAP.get(current_char, 'away')
            segments.append({
                'state': state,
                'start_offset': start_bucket * 10,
                'seconds': count * 10,
            })
            current_char = char
            count = 1
            start_bucket = idx

    # Final segment
    state = STATE_MAP.get(current_char, 'away')
    seg_seconds = count * 10
    if duration_seconds is not None:
        # Clamp last segment so sum matches session duration exactly
        prev_sum = sum(s['seconds'] for s in segments)
        seg_seconds = max(1, duration_seconds - prev_sum)

    segments.append({
        'state': state,
        'start_offset': start_bucket * 10,
        'seconds': seg_seconds,
    })

    return segments


def extract_timeline_moments(segments: list, events: list = None):
    """
    Finds 3 significant analytical moments for a study session:
    1. longest_focus_run: contiguous run of 'focused' or 'reading'
    2. longest_distraction_run: contiguous run of 'distracted'
    3. first_drowsy_moment: earliest occurrence of drowsy segment or yawn/microsleep event
    """
    longest_focus_run = None
    longest_distraction_run = None
    first_drowsy_moment = None

    # Track contiguous focus runs (merging adjacent focused and reading)
    current_focus = None
    for seg in segments:
        is_focus = seg['state'] in ('focused', 'reading')
        if is_focus:
            if current_focus is None:
                current_focus = {
                    'state': seg['state'],
                    'start_offset': seg['start_offset'],
                    'seconds': seg['seconds']
                }
            else:
                current_focus['seconds'] += seg['seconds']
        else:
            if current_focus:
                if longest_focus_run is None or current_focus['seconds'] > longest_focus_run['seconds']:
                    longest_focus_run = current_focus
                current_focus = None

        # Check distraction run
        if seg['state'] == 'distracted':
            if longest_distraction_run is None or seg['seconds'] > longest_distraction_run['seconds']:
                longest_distraction_run = {
                    'state': 'distracted',
                    'start_offset': seg['start_offset'],
                    'seconds': seg['seconds']
                }

        # Check first drowsy segment
        if seg['state'] == 'drowsy' and first_drowsy_moment is None:
            first_drowsy_moment = {
                'state': 'drowsy',
                'start_offset': seg['start_offset'],
                'seconds': seg['seconds']
            }

    if current_focus:
        if longest_focus_run is None or current_focus['seconds'] > longest_focus_run['seconds']:
            longest_focus_run = current_focus

    # Check discrete events if first drowsy moment was not in timeline or happened earlier
    if events:
        for evt in events:
            evt_type = getattr(evt, 'type', None) or (evt.get('type') if isinstance(evt, dict) else None)
            offset = getattr(evt, 'offset_seconds', None) if not isinstance(evt, dict) else evt.get('offset_seconds')
            if evt_type in ('yawn', 'microsleep', 'nod_off'):
                if offset is not None:
                    if first_drowsy_moment is None or offset < first_drowsy_moment['start_offset']:
                        first_drowsy_moment = {
                            'state': 'drowsy',
                            'type': evt_type,
                            'start_offset': offset,
                            'seconds': 10
                        }
                    break

    return {
        'longest_focus_run': longest_focus_run,
        'longest_distraction_run': longest_distraction_run,
        'first_drowsy_moment': first_drowsy_moment,
    }


def distribute_session_buckets(session, tz: ZoneInfo):
    """
    Distributes each 10-second bucket of a session into its local (date, hour, weekday).
    Guarantees that sessions crossing local midnight or hour boundaries allocate their seconds
    correctly to each respective local hour and date.
    
    Yields:
        (bucket_date, hour, weekday, state_char, bucket_seconds)
    """
    started_local = session.started_at.astimezone(tz)
    timeline = session.timeline or ''
    total_buckets = len(timeline)
    total_duration = session.duration_seconds

    if total_buckets == 0:
        # Fallback if timeline is empty: synthesize from duration & state totals
        # Divide into 10s chunks starting at started_local
        pass

    for idx, char in enumerate(timeline):
        bucket_start = started_local + timedelta(seconds=idx * 10)
        # Calculate bucket seconds (last bucket might be < 10s)
        if idx == total_buckets - 1:
            bucket_secs = max(1, total_duration - idx * 10)
        else:
            bucket_secs = 10

        yield (
            bucket_start.date(),
            bucket_start.hour,
            bucket_start.weekday(),  # 0=Monday, 6=Sunday
            char,
            bucket_secs
        )


def calculate_quantiles(non_zero_values: list):
    """
    Computes 25th, 50th, 75th percentiles (Q1, Q2, Q3) for heatmap levels.
    """
    if not non_zero_values:
        return 900, 1800, 3600  # Default 15m, 30m, 60m

    sorted_vals = sorted(non_zero_values)
    n = len(sorted_vals)

    def get_p(p):
        idx = (n - 1) * p
        lower = math.floor(idx)
        upper = math.ceil(idx)
        if lower == upper:
            return sorted_vals[int(lower)]
        return sorted_vals[lower] * (upper - idx) + sorted_vals[upper] * (idx - lower)

    q1 = get_p(0.25)
    q2 = get_p(0.50)
    q3 = get_p(0.75)

    # Ensure strictly increasing thresholds
    if q2 <= q1:
        q2 = q1 + 1
    if q3 <= q2:
        q3 = q2 + 1

    return q1, q2, q3


def get_heatmap_level(seconds: int, q1: float, q2: float, q3: float) -> int:
    """
    Maps daily study seconds to heatmap levels 0..4 based on user's own quantiles.
    """
    if seconds <= 0:
        return 0
    if seconds <= q1:
        return 1
    if seconds <= q2:
        return 2
    if seconds <= q3:
        return 3
    return 4
