"""
FocusMate AI - Module 14 Smart Scheduling Engine
Integrates Personal Productivity DNA (chronotype & hourly focus), existing StudyTasks,
adaptive Pomodoro session performance, and external calendar busy intervals.
"""

from datetime import datetime, timedelta, time
from zoneinfo import ZoneInfo
from django.utils import timezone

from analytics.services import AnalyticsService
from coach.predictors import suggest_adaptive_pomodoro
from studies.models import StudyTask
from .models import ScheduledBlock


def analyze_productivity_dna(user):
    """
    Reads the user's 30-day hourly focus analytics and adaptive Pomodoro performance
    to determine their chronotype and peak study hours.
    """
    hourly_res = AnalyticsService(user).get_hourly(range_str='30d') or {}
    hourly = hourly_res.get('hourly', []) if isinstance(hourly_res, dict) else []
    active_hours = [h for h in hourly if isinstance(h, dict) and (h.get('study_seconds') or 0) > 0]
    active_hours.sort(key=lambda h: (-float(h.get('focus_score') or 0), -float(h.get('study_seconds') or 0)))

    peak_hours = [int(h['hour']) for h in active_hours[:3] if 6 <= int(h['hour']) <= 22]
    if not peak_hours:
        peak_hours = [9, 15, 19]

    avg_peak_hour = sum(peak_hours) / len(peak_hours)
    if avg_peak_hour < 12:
        chronotype = 'morning_lark'
    elif avg_peak_hour < 17:
        chronotype = 'afternoon_peak'
    else:
        chronotype = 'night_owl'

    pomodoro = suggest_adaptive_pomodoro(user)
    block_minutes = max(25, min(90, int(pomodoro.get('focus_minutes') or 45)))
    break_minutes = max(5, min(20, int(pomodoro.get('break_minutes') or 10)))

    return {
        'chronotype': chronotype,
        'peak_hours': peak_hours,
        'recommended_block_minutes': block_minutes,
        'recommended_break_minutes': break_minutes,
        'hourly_scores': {int(h['hour']): float(h.get('focus_score') or 0) for h in active_hours},
    }


def _intervals_overlap(s1, e1, s2, e2):
    return s1 < e2 and s2 < e1


def generate_smart_weekly_schedule(user, start_date=None, busy_intervals=None, auto_confirm=False):
    """
    Generates a non-overlapping 7-day personalized study schedule from incomplete StudyTasks,
    Productivity DNA, and existing busy blocks.
    Preserves manually modified, confirmed, completed, and synced blocks.
    """
    tz_name = getattr(getattr(user, 'profile', None), 'timezone', 'Asia/Dhaka') or 'Asia/Dhaka'
    try:
        tz = ZoneInfo(tz_name)
    except Exception:
        tz_name = 'UTC'
        tz = ZoneInfo('UTC')

    if start_date is None:
        start_date = timezone.localdate()
    elif isinstance(start_date, str):
        start_date = datetime.strptime(start_date, "%Y-%m-%d").date()

    end_date = start_date + timedelta(days=7)
    range_start_dt = datetime.combine(start_date, time(0, 0), tzinfo=tz)
    range_end_dt = datetime.combine(end_date, time(0, 0), tzinfo=tz)

    dna = analyze_productivity_dna(user)
    block_mins = dna['recommended_block_minutes']
    break_mins = dna['recommended_break_minutes']
    peak_hours = dna['peak_hours']

    daily_goal = getattr(getattr(user, 'profile', None), 'daily_goal_minutes', 120) or 120
    max_daily_minutes = max(120, min(360, daily_goal + 60))

    # Delete only stale un-synced 'proposed' AI blocks in this 7-day window
    ScheduledBlock.objects.filter(
        user=user,
        source='ai_smart_schedule',
        status='proposed',
        manually_modified=False,
        sync_status='not_synced',
        start_at__gte=range_start_dt,
        start_at__lt=range_end_dt,
    ).delete()

    # Gather preserved blocks so new slots never overlap
    preserved = list(
        ScheduledBlock.objects.filter(
            user=user,
            start_at__gte=range_start_dt,
            start_at__lt=range_end_dt,
        ).exclude(status='cancelled')
    )
    occupied = [(b.start_at, b.end_at) for b in preserved]
    if busy_intervals:
        for b_start, b_end in busy_intervals:
            occupied.append((b_start, b_end))

    # Candidate hours ordered by Productivity DNA peak hours first, then sensible study hours
    fallback_hours = [8, 9, 10, 11, 14, 15, 16, 17, 19, 20, 21]
    ordered_hours = []
    for hr in peak_hours + fallback_hours:
        if hr not in ordered_hours:
            ordered_hours.append(hr)

    # Prioritize incomplete tasks
    priority_rank = {'urgent': 4, 'high': 3, 'medium': 2, 'low': 1}
    tasks = list(
        StudyTask.objects.filter(user=user)
        .exclude(status='completed')
        .select_related('subject')
    )
    tasks.sort(
        key=lambda t: (
            -priority_rank.get(t.priority, 1),
            t.due_date or (start_date + timedelta(days=30)),
            t.created_at,
        )
    )

    created_blocks = []
    daily_scheduled_mins = {start_date + timedelta(days=i): 0 for i in range(7)}
    for b in preserved:
        b_date = b.start_at.astimezone(tz).date()
        if b_date in daily_scheduled_mins:
            daily_scheduled_mins[b_date] += int((b.end_at - b.start_at).total_seconds() // 60)

    for task in tasks:
        actual_mins = (task.actual_focused_seconds or 0) / 60.0
        remaining_mins = max(block_mins, round((task.estimated_minutes or 45) - actual_mins))
        slots_needed = min(4, max(1, round(remaining_mins / block_mins)))
        placed = 0

        for day_idx in range(7):
            if placed >= slots_needed:
                break
            cur_day = start_date + timedelta(days=day_idx)
            if daily_scheduled_mins[cur_day] + block_mins > max_daily_minutes:
                continue

            for hr in ordered_hours:
                if placed >= slots_needed:
                    break
                slot_start = datetime.combine(cur_day, time(hr, 0), tzinfo=tz)
                slot_end = slot_start + timedelta(minutes=block_mins)

                # Skip past slots
                if slot_start <= timezone.now():
                    continue

                # Check overlap including buffer break
                buffered_start = slot_start - timedelta(minutes=break_mins)
                buffered_end = slot_end + timedelta(minutes=break_mins)
                if any(_intervals_overlap(buffered_start, buffered_end, o_s, o_e) for o_s, o_e in occupied):
                    continue

                is_peak = hr in peak_hours
                hour_score = dna['hourly_scores'].get(hr)
                reason_parts = [
                    f"Chronotype ({dna['chronotype'].replace('_', ' ')})"
                    + (f" — peak window ({hour_score:.0f}% avg focus)" if is_peak and hour_score else " — peak study slot" if is_peak else " — balanced open slot"),
                    f"Priority: {task.priority.upper()}",
                ]
                if task.due_date:
                    reason_parts.append(f"Due {task.due_date}")

                block = ScheduledBlock.objects.create(
                    user=user,
                    task=task,
                    subject=task.subject,
                    title=task.title,
                    description=task.description or '',
                    start_at=slot_start,
                    end_at=slot_end,
                    timezone_name=tz_name,
                    source='ai_smart_schedule',
                    status='confirmed' if auto_confirm else 'proposed',
                    ai_reason=" • ".join(reason_parts)[:400],
                )
                created_blocks.append(block)
                occupied.append((slot_start, slot_end))
                daily_scheduled_mins[cur_day] += block_mins
                placed += 1
                break  # Spread across days when multiple blocks needed

    return {
        'dna': dna,
        'created_count': len(created_blocks),
        'blocks': created_blocks,
    }
