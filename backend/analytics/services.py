"""
FocusMate AI - Analytics Service Layer
Provides robust, timezone-aware analytics calculations, aggregations, and data formatting.
Strictly scoped to the requesting user.
"""
from datetime import datetime, timedelta, date, time
from zoneinfo import ZoneInfo
from django.db.models import Sum, Count, Max, Avg, Q

from studies.models import StudySession, Subject, SessionEvent
from .utils import (
    get_user_timezone,
    parse_date_range,
    decode_timeline_segments,
    extract_timeline_moments,
    distribute_session_buckets,
    calculate_quantiles,
    get_heatmap_level,
)
from .insights import generate_insights


class AnalyticsService:
    def __init__(self, user):
        self.user = user
        self.tz = get_user_timezone(user)
        self.daily_goal_minutes = (
            user.profile.daily_goal_minutes
            if hasattr(user, 'profile') and user.profile
            else 120
        )

    def _get_base_queryset(self, range_str: str = '30d', subject_id: int = None, start_dt: datetime = None, end_dt: datetime = None):
        """
        Builds the base StudySession queryset for the user with optional date range and subject filtering.
        Capped at 5000 sessions with field optimization via only().
        """
        qs = StudySession.objects.filter(user=self.user)

        if subject_id is not None:
            if subject_id == 0 or str(subject_id).lower() == 'null':
                qs = qs.filter(subject__isnull=True)
            else:
                qs = qs.filter(subject_id=subject_id)

        if start_dt is not None:
            qs = qs.filter(started_at__gte=start_dt)
        if end_dt is not None:
            qs = qs.filter(started_at__lte=end_dt)

        return qs.select_related('subject').only(
            'id', 'client_id', 'started_at', 'ended_at', 'duration_seconds',
            'focused_seconds', 'reading_seconds', 'distracted_seconds', 'drowsy_seconds', 'away_seconds',
            'focus_score', 'longest_focus_streak_seconds', 'blink_count', 'yawn_count', 'microsleep_count',
            'avg_perclos', 'max_perclos', 'alerts_level1', 'alerts_level2', 'alerts_level3',
            'phone_seconds', 'phone_count', 'phone_detection_active_seconds', 'phone_frames_checked',
            'phone_visible_idle_seconds', 'phone_allowed_seconds', 'phone_model_version',
            'web_tracking_active_seconds', 'web_study_seconds', 'web_mixed_seconds', 'web_offtask_seconds',
            'web_neutral_seconds', 'web_outside_seconds', 'web_hidden_distraction_seconds', 'web_allowed_seconds',
            'web_tab_switches', 'web_offtask_episodes', 'web_nudges_shown', 'web_nudges_dismissed',
            'web_counted_as_distracted', 'extension_version',
            'timeline', 'subject_id', 'subject__name', 'subject__color'
        ).order_by('-started_at')[:5000]

    def get_overview(self, range_str: str = '30d', subject_id: int = None):
        """
        Computes aggregate metrics for the given period, the previous period, and delta changes.
        """
        start_dt, end_dt, prev_start_dt, prev_end_dt, days_count = parse_date_range(range_str, self.tz)

        # 1. Current period sessions
        current_sessions = list(self._get_base_queryset(range_str, subject_id, start_dt, end_dt))
        curr_metrics = self._compute_period_overview(current_sessions)

        # 2. Previous period sessions
        prev_metrics = None
        delta = None

        if prev_start_dt and prev_end_dt:
            prev_sessions = list(self._get_base_queryset(range_str, subject_id, prev_start_dt, prev_end_dt))
            prev_metrics = self._compute_period_overview(prev_sessions)

            # Compute delta
            delta = {}
            for key in ('total_seconds', 'focused_seconds', 'weighted_focus_score', 'sessions_count', 'avg_session_seconds', 'days_studied', 'goal_hit_days', 'phone_seconds', 'web_offtask_seconds'):
                c_val = curr_metrics.get(key)
                p_val = prev_metrics.get(key)
                if c_val is not None and p_val is not None:
                    diff = c_val - p_val
                    pct = round((diff / p_val * 100), 1) if p_val > 0 else (100.0 if c_val > 0 else 0.0)
                    delta[key] = {
                        'absolute': round(diff, 1) if isinstance(diff, float) else diff,
                        'percent': pct,
                    }
                else:
                    delta[key] = None

        return {
            'range': range_str,
            'days_in_range': days_count,
            **curr_metrics,
            'previous': prev_metrics,
            'delta': delta,
        }

    def _compute_period_overview(self, sessions: list) -> dict:
        """
        Helper to compute weighted focus score, total seconds, goal hit days, and counters.
        """
        if not sessions:
            return {
                'total_seconds': 0,
                'focused_seconds': 0,
                'weighted_focus_score': 0.0,
                'sessions_count': 0,
                'avg_session_seconds': 0,
                'longest_session_seconds': 0,
                'best_focus_streak_seconds': 0,
                'total_yawns': 0,
                'total_microsleeps': 0,
                'total_alerts': {'l1': 0, 'l2': 0, 'l3': 0, 'total': 0},
                'days_studied': 0,
                'goal_hit_days': 0,
                'phone_seconds': 0,
                'phone_share_of_distracted': 0.0,
                'phone_seconds_per_study_hour': 0.0,
                'sessions_with_phone_data': 0,
                'sessions_without_phone_data': 0,
                'web_offtask_seconds': 0,
                'web_offtask_share_of_study': 0.0,
                'web_hidden_distraction_seconds': 0,
                'web_tab_switches_per_study_hour': 0.0,
                'sessions_with_web_data': 0,
                'sessions_without_web_data': 0,
            }

        total_sec = sum(s.duration_seconds for s in sessions)
        focused_sec = sum(s.focused_seconds + s.reading_seconds for s in sessions)
        weighted_score = round((focused_sec / total_sec) * 100, 1) if total_sec > 0 else 0.0

        # Day-level grouping to count days_studied and goal_hit_days using user's timezone
        daily_study_seconds = {}
        for s in sessions:
            s_date = s.started_at.astimezone(self.tz).date()
            daily_study_seconds[s_date] = daily_study_seconds.get(s_date, 0) + s.duration_seconds

        days_studied = len(daily_study_seconds)
        goal_sec = self.daily_goal_minutes * 60
        goal_hit_days = sum(1 for secs in daily_study_seconds.values() if secs >= goal_sec and goal_sec > 0)

        l1 = sum(s.alerts_level1 for s in sessions)
        l2 = sum(s.alerts_level2 for s in sessions)
        l3 = sum(s.alerts_level3 for s in sessions)

        phone_sessions = [s for s in sessions if s.phone_seconds is not None]
        phone_sec = sum(s.phone_seconds or 0 for s in phone_sessions)
        distracted_sec = sum(s.distracted_seconds or 0 for s in sessions)
        phone_share = round((phone_sec / distracted_sec * 100), 1) if distracted_sec > 0 else 0.0
        phone_per_hour = round(phone_sec / (total_sec / 3600.0), 1) if total_sec > 0 else 0.0

        web_sessions = [s for s in sessions if s.web_tracking_active_seconds is not None]
        web_offtask_sec = sum(s.web_offtask_seconds or 0 for s in web_sessions)
        web_hidden_sec = sum(s.web_hidden_distraction_seconds or 0 for s in web_sessions)
        web_switches = sum(s.web_tab_switches or 0 for s in web_sessions)
        web_offtask_share = round((web_offtask_sec / total_sec * 100), 1) if total_sec > 0 else 0.0
        web_switches_per_hour = round(web_switches / (total_sec / 3600.0), 1) if total_sec > 0 else 0.0

        return {
            'total_seconds': total_sec,
            'focused_seconds': focused_sec,
            'weighted_focus_score': weighted_score,
            'sessions_count': len(sessions),
            'avg_session_seconds': round(total_sec / len(sessions)) if sessions else 0,
            'longest_session_seconds': max((s.duration_seconds for s in sessions), default=0),
            'best_focus_streak_seconds': max((s.longest_focus_streak_seconds for s in sessions), default=0),
            'total_yawns': sum(s.yawn_count for s in sessions),
            'total_microsleeps': sum(s.microsleep_count for s in sessions),
            'total_alerts': {
                'l1': l1,
                'l2': l2,
                'l3': l3,
                'total': l1 + l2 + l3,
            },
            'days_studied': days_studied,
            'goal_hit_days': goal_hit_days,
            'phone_seconds': phone_sec,
            'phone_share_of_distracted': phone_share,
            'phone_seconds_per_study_hour': phone_per_hour,
            'sessions_with_phone_data': len(phone_sessions),
            'sessions_without_phone_data': len(sessions) - len(phone_sessions),
            'web_offtask_seconds': web_offtask_sec,
            'web_offtask_share_of_study': web_offtask_share,
            'web_hidden_distraction_seconds': web_hidden_sec,
            'web_tab_switches_per_study_hour': web_switches_per_hour,
            'sessions_with_web_data': len(web_sessions),
            'sessions_without_web_data': len(sessions) - len(web_sessions),
        }

    def get_daily(self, range_str: str = '30d', subject_id: int = None):
        """
        Returns one row per local day in range, filling missing days with zeros.
        Distributes session timeline buckets across day boundaries.
        """
        start_dt, end_dt, _, _, days_count = parse_date_range(range_str, self.tz)
        sessions = list(self._get_base_queryset(range_str, subject_id, start_dt, end_dt))

        if days_count is None:
            # Range was 'all': derive min date from sessions or last 30 days
            if sessions:
                earliest_session = min(s.started_at.astimezone(self.tz).date() for s in sessions)
                start_date = earliest_session
            else:
                start_date = datetime.now(self.tz).date() - timedelta(days=29)
            end_date = datetime.now(self.tz).date()
        else:
            start_date = start_dt.date()
            end_date = end_dt.date()

        # Initialize dictionary for every day in range
        daily_data = {}
        curr_d = start_date
        while curr_d <= end_date:
            daily_data[curr_d] = {
                'date': curr_d.isoformat(),
                'study_seconds': 0,
                'focused_time': 0,
                'focus_score': None,
                'sessions_count': 0,
                'drowsy_seconds': 0,
                'distracted_seconds': 0,
            }
            curr_d += timedelta(days=1)

        # Distribute buckets into respective local dates
        for s in sessions:
            s_date = s.started_at.astimezone(self.tz).date()
            if s_date in daily_data:
                daily_data[s_date]['sessions_count'] += 1

            for bucket_date, hour, weekday, char, secs in distribute_session_buckets(s, self.tz):
                if bucket_date in daily_data:
                    row = daily_data[bucket_date]
                    row['study_seconds'] += secs
                    if char in ('F', 'R'):
                        row['focused_time'] += secs
                    elif char == 'D':
                        row['distracted_seconds'] += secs
                    elif char == 'Z':
                        row['drowsy_seconds'] += secs

        # Compute weighted focus score per day
        result = []
        for d in sorted(daily_data.keys()):
            row = daily_data[d]
            if row['study_seconds'] > 0:
                row['focus_score'] = round((row['focused_time'] / row['study_seconds']) * 100, 1)
            else:
                row['focus_score'] = None
            result.append(row)

        return result

    def get_state_split(self, range_str: str = '30d', subject_id: int = None):
        """
        Total seconds accumulated per attention state.
        """
        start_dt, end_dt, _, _, _ = parse_date_range(range_str, self.tz)
        sessions = list(self._get_base_queryset(range_str, subject_id, start_dt, end_dt))

        return {
            'focused': sum(s.focused_seconds for s in sessions),
            'reading': sum(s.reading_seconds for s in sessions),
            'distracted': sum(s.distracted_seconds for s in sessions),
            'drowsy': sum(s.drowsy_seconds for s in sessions),
            'away': sum(s.away_seconds for s in sessions),
        }

    def get_hourly(self, range_str: str = '30d', subject_id: int = None):
        """
        24 rows (hours 0..23) of study seconds, focused time, and focus score.
        Also calculates the best and worst 3-hour consecutive windows (min 10 min data rule).
        """
        start_dt, end_dt, _, _, _ = parse_date_range(range_str, self.tz)
        sessions = list(self._get_base_queryset(range_str, subject_id, start_dt, end_dt))

        hourly_rows = [{
            'hour': h,
            'study_seconds': 0,
            'focused_time': 0,
            'drowsy_seconds': 0,
            'distracted_seconds': 0,
            'focus_score': None,
        } for h in range(24)]

        for s in sessions:
            for bucket_date, hour, weekday, char, secs in distribute_session_buckets(s, self.tz):
                row = hourly_rows[hour]
                row['study_seconds'] += secs
                if char in ('F', 'R'):
                    row['focused_time'] += secs
                elif char == 'D':
                    row['distracted_seconds'] += secs
                elif char == 'Z':
                    row['drowsy_seconds'] += secs

        # Calculate scores (null if < 10 minutes / 600s)
        for row in hourly_rows:
            if row['study_seconds'] >= 600:
                row['focus_score'] = round((row['focused_time'] / row['study_seconds']) * 100, 1)
            else:
                row['focus_score'] = None

        # Top 3 consecutive-hour windows
        windows = []
        for h in range(24):
            w_hours = [h, (h + 1) % 24, (h + 2) % 24]
            tot_sec = sum(hourly_rows[idx]['study_seconds'] for idx in w_hours)
            foc_sec = sum(hourly_rows[idx]['focused_time'] for idx in w_hours)
            if tot_sec >= 600:
                score = round((foc_sec / tot_sec) * 100, 1)
                windows.append({
                    'start_hour': h,
                    'end_hour': (h + 3) % 24,
                    'study_seconds': tot_sec,
                    'focus_score': score,
                })

        windows.sort(key=lambda w: w['focus_score'], reverse=True)
        best_hours = windows[:3] if windows else []
        worst_hours = windows[-3:] if windows else []
        worst_hours.reverse()

        return {
            'hourly': hourly_rows,
            'best_hours': best_hours,
            'worst_hours': worst_hours,
        }

    def get_weekday_hour(self, range_str: str = '30d', subject_id: int = None):
        """
        7x24 matrix (weekday 0=Mon..6=Sun x hour 0..23).
        """
        start_dt, end_dt, _, _, _ = parse_date_range(range_str, self.tz)
        sessions = list(self._get_base_queryset(range_str, subject_id, start_dt, end_dt))

        # Initialize 7x24 grid
        grid = {}
        for w in range(7):
            for h in range(24):
                grid[(w, h)] = {'study_seconds': 0, 'focused_time': 0}

        for s in sessions:
            for bucket_date, hour, weekday, char, secs in distribute_session_buckets(s, self.tz):
                key = (weekday, hour)
                if key in grid:
                    grid[key]['study_seconds'] += secs
                    if char in ('F', 'R'):
                        grid[key]['focused_time'] += secs

        matrix = []
        for w in range(7):
            for h in range(24):
                cell = grid[(w, h)]
                secs = cell['study_seconds']
                score = round((cell['focused_time'] / secs) * 100, 1) if secs >= 600 else None
                matrix.append({
                    'weekday': w,
                    'hour': h,
                    'study_seconds': secs,
                    'focus_score': score,
                })

        return matrix

    def get_heatmap(self):
        """
        26-week (182-day) GitHub-style calendar heatmap.
        Levels 0..4 based on the user's non-zero study quantiles.
        """
        now_local = datetime.now(self.tz)
        today = now_local.date()
        start_date = today - timedelta(days=181)  # 182 days total
        start_dt = datetime.combine(start_date, time.min, tzinfo=self.tz)
        end_dt = datetime.combine(today, time.max, tzinfo=self.tz)

        sessions = list(self._get_base_queryset('all', None, start_dt, end_dt))

        # Group study seconds per day
        day_map = {}
        curr = start_date
        while curr <= today:
            day_map[curr] = 0
            curr += timedelta(days=1)

        for s in sessions:
            for bucket_date, hour, weekday, char, secs in distribute_session_buckets(s, self.tz):
                if bucket_date in day_map:
                    day_map[bucket_date] += secs

        # Calculate quantiles of non-zero study days
        non_zero = [sec for sec in day_map.values() if sec > 0]
        q1, q2, q3 = calculate_quantiles(non_zero)

        goal_sec = self.daily_goal_minutes * 60

        cells = []
        for d in sorted(day_map.keys()):
            sec = day_map[d]
            level = get_heatmap_level(sec, q1, q2, q3)
            goal_hit = bool(sec >= goal_sec and goal_sec > 0)
            cells.append({
                'date': d.isoformat(),
                'study_seconds': sec,
                'level': level,
                'goal_hit': goal_hit,
            })

        return {
            'days': cells,
            'quantiles': {
                'q1_seconds': round(q1),
                'q2_seconds': round(q2),
                'q3_seconds': round(q3),
            },
        }

    def get_subjects(self, range_str: str = '30d'):
        """
        Per-subject study breakdown and comparison.
        """
        start_dt, end_dt, _, _, _ = parse_date_range(range_str, self.tz)
        sessions = list(self._get_base_queryset(range_str, None, start_dt, end_dt))

        sub_map = {}
        for s in sessions:
            sid = s.subject_id
            if sid not in sub_map:
                sub_map[sid] = {
                    'subject_id': sid,
                    'name': s.subject.name if s.subject else 'No subject',
                    'color': s.subject.color if s.subject else '#94A3B8',
                    'study_seconds': 0,
                    'focused_seconds': 0,
                    'drowsy_seconds': 0,
                    'distracted_seconds': 0,
                    'sessions_count': 0,
                }
            entry = sub_map[sid]
            entry['study_seconds'] += s.duration_seconds
            entry['focused_seconds'] += (s.focused_seconds + s.reading_seconds)
            entry['drowsy_seconds'] += s.drowsy_seconds
            entry['distracted_seconds'] += s.distracted_seconds
            entry['sessions_count'] += 1

        result = []
        for entry in sub_map.values():
            tot = entry['study_seconds']
            score = round((entry['focused_seconds'] / tot) * 100, 1) if tot > 0 else None
            drowsy_share = round((entry['drowsy_seconds'] / tot) * 100, 1) if tot > 0 else 0.0
            distracted_share = round((entry['distracted_seconds'] / tot) * 100, 1) if tot > 0 else 0.0

            result.append({
                'subject_id': entry['subject_id'],
                'name': entry['name'],
                'color': entry['color'],
                'study_seconds': tot,
                'focus_score': score,
                'sessions_count': entry['sessions_count'],
                'drowsy_share': drowsy_share,
                'distracted_share': distracted_share,
            })

        # Sort by study seconds descending
        result.sort(key=lambda x: x['study_seconds'], reverse=True)
        return result

    def get_duration_buckets(self, range_str: str = '30d', subject_id: int = None):
        """
        Aggregates weighted focus scores across standard session duration buckets.
        """
        start_dt, end_dt, _, _, _ = parse_date_range(range_str, self.tz)
        sessions = list(self._get_base_queryset(range_str, subject_id, start_dt, end_dt))

        bucket_definitions = [
            ('<15m', 0, 900),
            ('15-30m', 900, 1800),
            ('30-60m', 1800, 3600),
            ('60-90m', 3600, 5400),
            ('>90m', 5400, 1000000),
        ]

        buckets_map = {b[0]: {'sessions_count': 0, 'study_seconds': 0, 'focused_seconds': 0} for b in bucket_definitions}

        for s in sessions:
            dur = s.duration_seconds
            for b_name, b_min, b_max in bucket_definitions:
                if b_min <= dur < b_max:
                    buckets_map[b_name]['sessions_count'] += 1
                    buckets_map[b_name]['study_seconds'] += dur
                    buckets_map[b_name]['focused_seconds'] += (s.focused_seconds + s.reading_seconds)
                    break

        result = []
        for b_name, _, _ in bucket_definitions:
            data = buckets_map[b_name]
            score = (
                round((data['focused_seconds'] / data['study_seconds']) * 100, 1)
                if data['study_seconds'] > 0
                else None
            )
            result.append({
                'bucket': b_name,
                'sessions_count': data['sessions_count'],
                'avg_weighted_score': score,
                'total_seconds': data['study_seconds'],
            })

        return result

    def get_session_timeline(self, session_id):
        """
        Retrieves decoded timeline segments, events, and automatic moments for a single session.
        """
        session = StudySession.objects.filter(user=self.user, id=session_id).first()
        if not session:
            return None

        segments = decode_timeline_segments(session.timeline, session.duration_seconds)
        events = list(SessionEvent.objects.filter(session=session).order_by('offset_seconds'))
        moments = extract_timeline_moments(segments, events)

        formatted_events = [{
            'type': evt.type,
            'offset_seconds': evt.offset_seconds,
            'payload': evt.payload,
        } for evt in events]

        return {
            'session_id': str(session.id),
            'client_id': str(session.client_id),
            'started_at': session.started_at.isoformat(),
            'ended_at': session.ended_at.isoformat(),
            'duration_seconds': session.duration_seconds,
            'focus_score': session.focus_score,
            'subject_id': session.subject_id,
            'subject_name': session.subject.name if session.subject else None,
            'subject_color': session.subject.color if session.subject else None,
            'notes': session.notes,
            'segments': segments,
            'events': formatted_events,
            'moments': moments,
        }

    def get_insights(self, range_str: str = '30d', subject_id: int = None):
        """
        Collects comprehensive metrics and feeds them to the deterministic rule-based insights engine.
        """
        overview = self.get_overview(range_str, subject_id)
        hourly_data = self.get_hourly(range_str, subject_id)
        subjects = self.get_subjects(range_str)
        buckets = self.get_duration_buckets(range_str, subject_id)

        # Compute long vs short session fatigue metrics
        start_dt, end_dt, _, _, _ = parse_date_range(range_str, self.tz)
        sessions = list(self._get_base_queryset(range_str, subject_id, start_dt, end_dt))

        short_sessions = [s for s in sessions if s.duration_seconds <= 3600]
        long_sessions = [s for s in sessions if s.duration_seconds > 3600]

        short_score = None
        if len(short_sessions) >= 2:
            s_foc = sum(s.focused_seconds + s.reading_seconds for s in short_sessions)
            s_tot = sum(s.duration_seconds for s in short_sessions)
            short_score = round((s_foc / s_tot) * 100, 1) if s_tot > 0 else None

        long_score = None
        if len(long_sessions) >= 2:
            l_foc = sum(s.focused_seconds + s.reading_seconds for s in long_sessions)
            l_tot = sum(s.duration_seconds for s in long_sessions)
            long_score = round((l_foc / l_tot) * 100, 1) if l_tot > 0 else None

        # Check late alerts in sessions (after 45m / 2700s)
        late_alerts_count = SessionEvent.objects.filter(
            session__in=sessions,
            offset_seconds__gte=2700,
            type__in=['alert_l2', 'alert_l3', 'microsleep', 'nod_off']
        ).count()

        insight_payload = {
            'sessions_count': overview['sessions_count'],
            'days_studied': overview['days_studied'],
            'days_in_range': overview.get('days_in_range'),
            'total_seconds': overview['total_seconds'],
            'focused_seconds': overview['focused_seconds'],
            'drowsy_seconds': sum(s.drowsy_seconds for s in sessions),
            'weighted_focus_score': overview['weighted_focus_score'],
            'total_yawns': overview['total_yawns'],
            'total_microsleeps': overview['total_microsleeps'],
            'goal_hit_days': overview['goal_hit_days'],
            'hourly': hourly_data.get('hourly', []),
            'subjects': subjects,
            'duration_buckets': buckets,
            'session_fatigue': {
                'short_score': short_score,
                'long_score': long_score,
            },
            'late_alerts_count': late_alerts_count,
            'web_offtask_seconds': overview.get('web_offtask_seconds', 0),
            'web_hidden_distraction_seconds': overview.get('web_hidden_distraction_seconds', 0),
            'web_tab_switches_per_study_hour': overview.get('web_tab_switches_per_study_hour', 0.0),
            'sessions_with_web_data': overview.get('sessions_with_web_data', 0),
            'clean_browser_sessions': sum(1 for s in sessions if (s.web_tracking_active_seconds or 0) > 0 and (s.web_offtask_seconds or 0) == 0),
            'previous': overview.get('previous'),
        }

        return generate_insights(insight_payload)

    def get_weekly_report(self, week_str: str = None):
        """
        Computes an ISO-week report (Monday to Sunday) for the specified week (e.g. '2026-W19').
        Defaults to the last complete ISO week if week_str is None.
        """
        now_local = datetime.now(self.tz)

        if week_str:
            # Parse 'YYYY-Www'
            year, week_num = week_str.split('-W')
            start_date = date.fromisocalendar(int(year), int(week_num), 1)
        else:
            # Last full ISO week: go back 1 week from current week
            current_isocal = now_local.date().isocalendar()
            # If current day is Monday, go back 7 days; otherwise go back to Monday of previous week
            days_since_monday = now_local.weekday()
            current_monday = now_local.date() - timedelta(days=days_since_monday)
            start_date = current_monday - timedelta(days=7)

        end_date = start_date + timedelta(days=6)
        iso_year, iso_week, _ = start_date.isocalendar()
        formatted_week_str = f"{iso_year}-W{iso_week:02d}"

        start_dt = datetime.combine(start_date, time.min, tzinfo=self.tz)
        end_dt = datetime.combine(end_date, time.max, tzinfo=self.tz)

        # Previous week
        prev_start_date = start_date - timedelta(days=7)
        prev_end_date = prev_start_date + timedelta(days=6)
        prev_start_dt = datetime.combine(prev_start_date, time.min, tzinfo=self.tz)
        prev_end_dt = datetime.combine(prev_end_date, time.max, tzinfo=self.tz)

        curr_sessions = list(self._get_base_queryset('all', None, start_dt, end_dt))
        prev_sessions = list(self._get_base_queryset('all', None, prev_start_dt, prev_end_dt))

        curr_overview = self._compute_period_overview(curr_sessions)
        prev_overview = self._compute_period_overview(prev_sessions)

        # Daily breakdown Mon..Sun
        daily_breakdown = []
        goal_hit_days_arr = []
        best_day = None
        worst_day = None
        goal_sec = self.daily_goal_minutes * 60

        for day_offset in range(7):
            d = start_date + timedelta(days=day_offset)
            d_sessions = [s for s in curr_sessions if s.started_at.astimezone(self.tz).date() == d]
            d_tot = sum(s.duration_seconds for s in d_sessions)
            d_foc = sum(s.focused_seconds + s.reading_seconds for s in d_sessions)
            d_score = round((d_foc / d_tot) * 100, 1) if d_tot > 0 else None
            is_goal_hit = bool(d_tot >= goal_sec and goal_sec > 0)

            day_obj = {
                'date': d.isoformat(),
                'weekday': day_offset,
                'study_seconds': d_tot,
                'focused_time': d_foc,
                'focus_score': d_score,
                'sessions_count': len(d_sessions),
                'goal_hit': is_goal_hit,
            }
            daily_breakdown.append(day_obj)
            goal_hit_days_arr.append(is_goal_hit)

            if d_tot > 0:
                if best_day is None or (d_score or 0) > (best_day['focus_score'] or 0):
                    best_day = day_obj
                if worst_day is None or (d_score or 0) < (worst_day['focus_score'] or 0):
                    worst_day = day_obj

        # Hourly for week
        hourly_res = self.get_hourly('7d')
        best_hour_window = hourly_res.get('best_hours', [None])[0]

        # Top subject for week
        subjects_week = self.get_subjects('7d')
        top_subject = subjects_week[0] if subjects_week else None

        # Deltas
        time_delta = curr_overview['total_seconds'] - prev_overview['total_seconds']
        score_delta = round(curr_overview['weighted_focus_score'] - prev_overview['weighted_focus_score'], 1)

        # Highlight sentence code
        highlight_code = 'HIGHLIGHT_STEADY_START'
        if sum(goal_hit_days_arr) >= 5:
            highlight_code = 'HIGHLIGHT_GOAL_CRUSHED'
        elif curr_overview['weighted_focus_score'] >= 80 and curr_overview['total_seconds'] >= 7200:
            highlight_code = 'HIGHLIGHT_FOCUS_CHAMPION'
        elif curr_overview['days_studied'] >= 5:
            highlight_code = 'HIGHLIGHT_CONSISTENT_WEEK'

        insights = self.get_insights('7d')[:3]

        return {
            'week': formatted_week_str,
            'start_date': start_date.isoformat(),
            'end_date': end_date.isoformat(),
            'study_seconds': curr_overview['total_seconds'],
            'focused_time': curr_overview['focused_seconds'],
            'focus_score': curr_overview['weighted_focus_score'],
            'days_studied': curr_overview['days_studied'],
            'previous_week': {
                'study_seconds': prev_overview['total_seconds'],
                'focused_time': prev_overview['focused_seconds'],
                'focus_score': prev_overview['weighted_focus_score'],
            },
            'delta': {
                'study_seconds_delta': time_delta,
                'focus_score_delta': score_delta,
            },
            'goal_hit_days': goal_hit_days_arr,
            'daily_breakdown': daily_breakdown,
            'best_day': best_day,
            'worst_day': worst_day,
            'best_hour_window': best_hour_window,
            'top_subject': top_subject,
            'insights': insights,
            'highlight_code': highlight_code,
        }

    def get_phone_analytics(self, range_str: str = '30d', subject_id: int = None):
        """
        Computes detailed phone analytics including hourly distribution,
        per-subject rates, trend, and phone-free session statistics.
        """
        start_dt, end_dt, _, _, days_count = parse_date_range(range_str, self.tz)
        sessions = list(self._get_base_queryset(range_str, subject_id, start_dt, end_dt))
        phone_sessions = [s for s in sessions if s.phone_seconds is not None]

        has_data = len(phone_sessions) > 0
        total_phone_seconds = sum(s.phone_seconds or 0 for s in phone_sessions)
        total_distracted_seconds = sum(s.distracted_seconds or 0 for s in phone_sessions)
        avg_phone_rate_pct = round((total_phone_seconds / total_distracted_seconds * 100), 1) if total_distracted_seconds > 0 else 0.0
        phone_free_sessions = sum(1 for s in phone_sessions if (s.phone_detection_active_seconds or 0) > 0 and (s.phone_seconds or 0) == 0)

        # Hourly distribution from events (or fallback)
        hourly = [{'hour': h, 'phone_seconds': 0, 'sessions': 0} for h in range(24)]

        # Per-subject phone minutes per study hour
        subject_map = {}
        for s in phone_sessions:
            sub_id = s.subject_id or 0
            sub_name = s.subject.name if s.subject else 'Unassigned'
            if sub_id not in subject_map:
                subject_map[sub_id] = {'subject_id': sub_id, 'subject_name': sub_name, 'phone_seconds': 0, 'study_seconds': 0}
            subject_map[sub_id]['phone_seconds'] += s.phone_seconds or 0
            subject_map[sub_id]['study_seconds'] += s.duration_seconds or 0

        by_subject = []
        for sm in subject_map.values():
            rate = round((sm['phone_seconds'] / sm['study_seconds'] * 100), 1) if sm['study_seconds'] > 0 else 0.0
            by_subject.append({
                'subject_id': sm['subject_id'],
                'subject_name': sm['subject_name'],
                'phone_rate_pct': rate,
                'phone_seconds': sm['phone_seconds'],
            })
        by_subject.sort(key=lambda x: x['phone_rate_pct'], reverse=True)

        session_ids = [s.id for s in phone_sessions]
        events = SessionEvent.objects.filter(session_id__in=session_ids, type__in=['phone_start', 'phone_end']).order_by('offset_seconds')
        approximate = False

        if events.exists():
            session_dict = {s.id: s for s in phone_sessions}
            for ev in events:
                sess = session_dict.get(ev.session_id)
                if not sess:
                    continue
                ev_time = sess.started_at + timedelta(seconds=ev.offset_seconds)
                local_time = ev_time.astimezone(self.tz)
                h = local_time.hour
                hourly[h]['sessions'] += 1
            for s in phone_sessions:
                local_start = s.started_at.astimezone(self.tz)
                h = local_start.hour
                hourly[h]['phone_seconds'] += s.phone_seconds or 0
        else:
            approximate = True
            for s in phone_sessions:
                local_start = s.started_at.astimezone(self.tz)
                h = local_start.hour
                hourly[h]['phone_seconds'] += s.phone_seconds or 0
                hourly[h]['sessions'] += 1

        # Daily trend
        daily_map = {}
        for s in phone_sessions:
            local_date = s.started_at.astimezone(self.tz).date().isoformat()
            if local_date not in daily_map:
                daily_map[local_date] = {'phone_seconds': 0, 'distracted_seconds': 0}
            daily_map[local_date]['phone_seconds'] += s.phone_seconds or 0
            daily_map[local_date]['distracted_seconds'] += s.distracted_seconds or 0

        trend = []
        for d in sorted(daily_map.keys()):
            dist = daily_map[d]['distracted_seconds']
            p_sec = daily_map[d]['phone_seconds']
            rate = round((p_sec / dist * 100), 1) if dist > 0 else 0.0
            trend.append({'date': d, 'phone_rate_pct': rate, 'phone_minutes': round(p_sec / 60.0, 1)})

        return {
            'has_data': has_data,
            'approximate': approximate,
            'phone_sessions_count': len(phone_sessions),
            'sessions_without_phone_data': len(sessions) - len(phone_sessions),
            'total_phone_seconds': total_phone_seconds,
            'avg_phone_rate_pct': avg_phone_rate_pct,
            'phone_free_sessions': phone_free_sessions,
            'phone_free_session_rate': round((phone_free_sessions / len(phone_sessions) * 100), 1) if phone_sessions else 0.0,
            'hourly': hourly,
            'by_subject': by_subject,
            'trend': trend,
        }

    def get_web_analytics(self, range_str: str = '30d', subject_id: int = None):
        """
        Computes detailed web companion analytics including category breakdown,
        hourly distribution, per-subject rates, trend, and clean browsing session statistics.
        """
        start_dt, end_dt, _, _, days_count = parse_date_range(range_str, self.tz)
        sessions = list(self._get_base_queryset(range_str, subject_id, start_dt, end_dt))
        web_sessions = [s for s in sessions if s.web_tracking_active_seconds is not None]

        has_data = len(web_sessions) > 0
        total_tracking_seconds = sum(s.web_tracking_active_seconds or 0 for s in web_sessions)
        total_study_seconds = sum(s.web_study_seconds or 0 for s in web_sessions)
        total_offtask_seconds = sum(s.web_offtask_seconds or 0 for s in web_sessions)
        total_mixed_seconds = sum(s.web_mixed_seconds or 0 for s in web_sessions)
        total_neutral_seconds = sum(s.web_neutral_seconds or 0 for s in web_sessions)
        total_outside_seconds = sum(s.web_outside_seconds or 0 for s in web_sessions)
        total_hidden_distraction_seconds = sum(s.web_hidden_distraction_seconds or 0 for s in web_sessions)
        total_allowed_seconds = sum(s.web_allowed_seconds or 0 for s in web_sessions)
        total_tab_switches = sum(s.web_tab_switches or 0 for s in web_sessions)
        total_offtask_episodes = sum(s.web_offtask_episodes or 0 for s in web_sessions)
        total_nudges_shown = sum(s.web_nudges_shown or 0 for s in web_sessions)
        total_nudges_dismissed = sum(s.web_nudges_dismissed or 0 for s in web_sessions)

        total_study_all = sum(s.duration_seconds for s in web_sessions)
        offtask_share_pct = round((total_offtask_seconds / total_study_all * 100), 1) if total_study_all > 0 else 0.0
        hidden_share_pct = round((total_hidden_distraction_seconds / total_study_all * 100), 1) if total_study_all > 0 else 0.0
        switches_per_hour = round(total_tab_switches / (total_study_all / 3600.0), 1) if total_study_all > 0 else 0.0

        clean_browser_sessions = sum(1 for s in web_sessions if (s.web_tracking_active_seconds or 0) > 0 and (s.web_offtask_seconds or 0) == 0)
        clean_browser_rate = round((clean_browser_sessions / len(web_sessions) * 100), 1) if web_sessions else 0.0

        categories = {
            'study_seconds': total_study_seconds,
            'mixed_seconds': total_mixed_seconds,
            'offtask_seconds': total_offtask_seconds,
            'neutral_seconds': total_neutral_seconds,
            'outside_seconds': total_outside_seconds,
            'allowed_seconds': total_allowed_seconds,
        }

        # Hourly distribution from events (or fallback)
        hourly = [{'hour': h, 'offtask_seconds': 0, 'sessions': 0} for h in range(24)]
        session_ids = [s.id for s in web_sessions]
        events = SessionEvent.objects.filter(session_id__in=session_ids, type__in=['web_offtask_start', 'web_offtask_end']).order_by('offset_seconds')
        approximate = False

        if events.exists():
            session_dict = {s.id: s for s in web_sessions}
            for ev in events:
                sess = session_dict.get(ev.session_id)
                if not sess:
                    continue
                ev_time = sess.started_at + timedelta(seconds=ev.offset_seconds)
                local_time = ev_time.astimezone(self.tz)
                h = local_time.hour
                hourly[h]['sessions'] += 1
            for s in web_sessions:
                local_start = s.started_at.astimezone(self.tz)
                h = local_start.hour
                hourly[h]['offtask_seconds'] += s.web_offtask_seconds or 0
        else:
            approximate = True
            for s in web_sessions:
                local_start = s.started_at.astimezone(self.tz)
                h = local_start.hour
                hourly[h]['offtask_seconds'] += s.web_offtask_seconds or 0
                hourly[h]['sessions'] += 1

        # Per-subject breakdown
        subject_map = {}
        for s in web_sessions:
            sub_id = s.subject_id or 0
            sub_name = s.subject.name if s.subject else 'Unassigned'
            if sub_id not in subject_map:
                subject_map[sub_id] = {'subject_id': sub_id, 'subject_name': sub_name, 'offtask_seconds': 0, 'study_seconds': 0}
            subject_map[sub_id]['offtask_seconds'] += s.web_offtask_seconds or 0
            subject_map[sub_id]['study_seconds'] += s.duration_seconds or 0

        by_subject = []
        for sm in subject_map.values():
            rate = round((sm['offtask_seconds'] / sm['study_seconds'] * 100), 1) if sm['study_seconds'] > 0 else 0.0
            by_subject.append({
                'subject_id': sm['subject_id'],
                'subject_name': sm['subject_name'],
                'offtask_rate_pct': rate,
                'offtask_seconds': sm['offtask_seconds'],
            })
        by_subject.sort(key=lambda x: x['offtask_rate_pct'], reverse=True)

        # Daily trend
        daily_map = {}
        for s in web_sessions:
            local_date = s.started_at.astimezone(self.tz).date().isoformat()
            if local_date not in daily_map:
                daily_map[local_date] = {'offtask_seconds': 0, 'study_seconds': 0, 'hidden_seconds': 0}
            daily_map[local_date]['offtask_seconds'] += s.web_offtask_seconds or 0
            daily_map[local_date]['study_seconds'] += s.duration_seconds or 0
            daily_map[local_date]['hidden_seconds'] += s.web_hidden_distraction_seconds or 0

        trend = []
        for d in sorted(daily_map.keys()):
            s_sec = daily_map[d]['study_seconds']
            off_sec = daily_map[d]['offtask_seconds']
            hid_sec = daily_map[d]['hidden_seconds']
            rate = round((off_sec / s_sec * 100), 1) if s_sec > 0 else 0.0
            trend.append({
                'date': d,
                'offtask_rate_pct': rate,
                'offtask_minutes': round(off_sec / 60.0, 1),
                'hidden_distraction_minutes': round(hid_sec / 60.0, 1),
            })

        return {
            'has_data': has_data,
            'approximate': approximate,
            'web_sessions_count': len(web_sessions),
            'sessions_without_web_data': len(sessions) - len(web_sessions),
            'total_tracking_seconds': total_tracking_seconds,
            'total_study_seconds': total_study_seconds,
            'total_offtask_seconds': total_offtask_seconds,
            'total_mixed_seconds': total_mixed_seconds,
            'total_neutral_seconds': total_neutral_seconds,
            'total_outside_seconds': total_outside_seconds,
            'total_hidden_distraction_seconds': total_hidden_distraction_seconds,
            'total_allowed_seconds': total_allowed_seconds,
            'total_tab_switches': total_tab_switches,
            'total_offtask_episodes': total_offtask_episodes,
            'total_nudges_shown': total_nudges_shown,
            'total_nudges_dismissed': total_nudges_dismissed,
            'offtask_share_pct': offtask_share_pct,
            'hidden_distraction_share_pct': hidden_share_pct,
            'tab_switches_per_hour': switches_per_hour,
            'clean_browser_sessions': clean_browser_sessions,
            'clean_browser_rate': clean_browser_rate,
            'categories': categories,
            'hourly': hourly,
            'by_subject': by_subject,
            'trend': trend,
        }
