"""
FocusMate AI - Module 14 iCalendar (.ics) Export & Import Utilities
Supports RFC 5545 VCALENDAR / VEVENT import & export (distinct from live OAuth sync).
"""

import re
from datetime import datetime, timezone as dt_timezone
from zoneinfo import ZoneInfo


def _escape_ics_text(text):
    if not text:
        return ''
    return (
        str(text)
        .replace('\\', '\\\\')
        .replace(';', '\\;')
        .replace(',', '\\,')
        .replace('\r\n', '\\n')
        .replace('\n', '\\n')
    )


def _unescape_ics_text(text):
    if not text:
        return ''
    return (
        str(text)
        .replace('\\n', '\n')
        .replace('\\,', ',')
        .replace('\\;', ';')
        .replace('\\\\', '\\')
    )


def export_blocks_to_ics(blocks, calendar_name="FocusMate AI Study Schedule"):
    """
    Exports a queryset or list of ScheduledBlock instances to an RFC 5545 .ics string.
    """
    lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//FocusMate AI//Smart Schedule 1.0//EN",
        "CALSCALE:GREGORIAN",
        f"X-WR-CALNAME:{_escape_ics_text(calendar_name)}",
    ]

    now_utc = datetime.now(dt_timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    for block in blocks:
        if getattr(block, 'status', '') == 'cancelled':
            continue
        start_utc = block.start_at.astimezone(dt_timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        end_utc = block.end_at.astimezone(dt_timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        uid = f"focusmate-{block.id}@focusmate.ai"
        desc_parts = []
        if block.description:
            desc_parts.append(block.description)
        if block.ai_reason:
            desc_parts.append(f"AI Reason: {block.ai_reason}")
        description = "\n".join(desc_parts)

        lines.extend([
            "BEGIN:VEVENT",
            f"UID:{uid}",
            f"DTSTAMP:{now_utc}",
            f"DTSTART:{start_utc}",
            f"DTEND:{end_utc}",
            f"SUMMARY:{_escape_ics_text(block.title)}",
            f"DESCRIPTION:{_escape_ics_text(description)}",
            f"STATUS:{'CONFIRMED' if block.status in ('confirmed', 'completed') else 'TENTATIVE'}",
            "END:VEVENT",
        ])

    lines.append("END:VCALENDAR")
    return "\r\n".join(lines) + "\r\n"


def _parse_ics_datetime(raw_key, raw_val):
    """
    Parses DTSTART/DTEND in formats:
    - 20261128T090000Z
    - 20261128T090000
    - 20261128 (all-day)
    Supports TZID=... parameter on key.
    """
    val = raw_val.strip()
    tz_obj = dt_timezone.utc
    tz_match = re.search(r'TZID=([^;:]+)', raw_key)
    if tz_match:
        try:
            tz_obj = ZoneInfo(tz_match.group(1))
        except Exception:
            tz_obj = dt_timezone.utc

    if val.endswith('Z') and len(val) >= 16:
        return datetime.strptime(val[:16], "%Y%m%dT%H%M%SZ").replace(tzinfo=dt_timezone.utc)
    if 'T' in val and len(val) >= 15:
        return datetime.strptime(val[:15], "%Y%m%dT%H%M%S").replace(tzinfo=tz_obj)
    if len(val) == 8 and val.isdigit():
        return datetime.strptime(val, "%Y%m%d").replace(tzinfo=tz_obj)
    raise ValueError(f"Unsupported iCalendar datetime format: {val}")


def parse_ics_events(ics_text):
    """
    Parses VEVENT blocks from an .ics file string.
    Returns list of dicts: { uid, summary, description, start_at, end_at }.
    """
    if not ics_text or 'BEGIN:VCALENDAR' not in ics_text:
        raise ValueError("Invalid iCalendar (.ics) content: missing VCALENDAR header.")

    # Unfold RFC 5545 folded lines (CRLF + space/tab)
    unfolded = re.sub(r'\r?\n[ \t]', '', ics_text)
    events = []
    current = None

    for line in unfolded.splitlines():
        line = line.strip()
        if line == 'BEGIN:VEVENT':
            current = {}
            continue
        if line == 'END:VEVENT':
            if current and current.get('start_at') and current.get('end_at') and current.get('summary'):
                if current['end_at'] > current['start_at']:
                    events.append(current)
            current = None
            continue
        if current is None or ':' not in line:
            continue

        key, val = line.split(':', 1)
        base_key = key.split(';', 1)[0].upper()
        if base_key == 'UID':
            current['uid'] = val.strip()[:255]
        elif base_key == 'SUMMARY':
            current['summary'] = _unescape_ics_text(val.strip())[:200]
        elif base_key == 'DESCRIPTION':
            current['description'] = _unescape_ics_text(val.strip())[:1000]
        elif base_key == 'DTSTART':
            try:
                current['start_at'] = _parse_ics_datetime(key, val)
            except ValueError:
                pass
        elif base_key == 'DTEND':
            try:
                current['end_at'] = _parse_ics_datetime(key, val)
            except ValueError:
                pass

    return events
