"""
FocusMate AI - Module 14 External Calendar Synchronization Service
Handles token refresh, duplicate prevention, conflict detection,
and safe two-way sync without silently overwriting manual edits.
"""

from datetime import datetime, timedelta, timezone as dt_timezone
from django.utils import timezone
from .models import ScheduledBlock
from .providers import get_calendar_provider, CalendarProviderError


def ensure_valid_access_token(connection, provider=None):
    """
    Returns a valid access token for the connection, refreshing automatically if expired.
    Marks connection as 'revoked' if refresh fails due to revoked consent.
    """
    provider = provider or get_calendar_provider(connection.provider)
    if not connection.is_token_expired():
        token = connection.get_access_token()
        if token:
            return token

    refresh_tok = connection.get_refresh_token()
    if not refresh_tok:
        connection.status = 'expired'
        connection.last_sync_error = 'Access token expired and no refresh token available. Please reconnect.'
        connection.save(update_fields=['status', 'last_sync_error', 'updated_at'])
        raise CalendarProviderError(connection.last_sync_error, status_code=401, is_auth_revoked=True)

    try:
        refreshed = provider.refresh_access_token(refresh_tok)
        connection.set_tokens(
            access_token=refreshed['access_token'],
            refresh_token=refreshed.get('refresh_token'),
            expires_in_seconds=refreshed.get('expires_in', 3600),
        )
        connection.save()
        return refreshed['access_token']
    except CalendarProviderError as exc:
        connection.status = 'revoked' if exc.is_auth_revoked else 'expired'
        connection.last_sync_error = exc.message
        connection.save(update_fields=['status', 'last_sync_error', 'updated_at'])
        raise


def _parse_iso_dt(iso_str):
    if iso_str.endswith('Z'):
        iso_str = iso_str[:-1] + '+00:00'
    dt = datetime.fromisoformat(iso_str)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=dt_timezone.utc)
    return dt


def sync_connection_events(connection, blocks_queryset=None, provider=None):
    """
    Synchronizes FocusMate ScheduledBlocks with an external CalendarConnection:
    1. Fetches external events for the next 14 days to detect conflicts & remote deletions.
    2. Creates or updates approved ('confirmed') blocks on the external calendar.
    3. Safely deletes external events for cancelled blocks that were previously synced.
    """
    provider = provider or get_calendar_provider(connection.provider)
    access_token = ensure_valid_access_token(connection, provider=provider)

    now = timezone.now()
    time_min = (now - timedelta(days=1)).astimezone(dt_timezone.utc).isoformat()
    time_max = (now + timedelta(days=14)).astimezone(dt_timezone.utc).isoformat()

    try:
        remote_events = provider.list_events(access_token, time_min, time_max)
    except CalendarProviderError as exc:
        if exc.is_auth_revoked:
            connection.status = 'revoked'
        connection.last_sync_error = exc.message
        connection.save(update_fields=['status', 'last_sync_error', 'updated_at'])
        raise

    remote_by_id = {ev['id']: ev for ev in remote_events if ev.get('id')}

    if blocks_queryset is None:
        blocks_queryset = ScheduledBlock.objects.filter(
            user=connection.user,
            start_at__gte=now - timedelta(days=1),
            start_at__lte=now + timedelta(days=14),
        )

    stats = {'created': 0, 'updated': 0, 'cancelled': 0, 'conflicts': 0, 'errors': 0}

    for block in blocks_queryset:
        # Conflict detection against remote events not owned by this block
        conflict_hit = None
        for rem in remote_events:
            if rem['id'] == block.external_event_id or rem.get('status') == 'cancelled':
                continue
            try:
                rem_s = _parse_iso_dt(rem['start_iso'])
                rem_e = _parse_iso_dt(rem['end_iso'])
                if block.start_at < rem_e and rem_s < block.end_at:
                    conflict_hit = rem.get('summary', 'External Event')
                    break
            except Exception:
                continue

        if conflict_hit and block.status != 'cancelled':
            block.has_conflict = True
            block.conflict_summary = f"Overlaps with {connection.provider.title()} event: {conflict_hit}"[:300]
            stats['conflicts'] += 1
        elif block.has_conflict:
            block.has_conflict = False
            block.conflict_summary = ''

        # Handle cancelled blocks -> delete remote event safely
        if block.status == 'cancelled':
            if block.external_event_id and block.external_provider == connection.provider:
                try:
                    provider.delete_event(access_token, block.external_event_id)
                    block.external_event_id = ''
                    block.external_etag = ''
                    block.sync_status = 'not_synced'
                    block.sync_error = ''
                    stats['cancelled'] += 1
                except CalendarProviderError as exc:
                    block.sync_status = 'error'
                    block.sync_error = exc.message[:300]
                    stats['errors'] += 1
            block.save()
            continue

        # Only push approved ('confirmed') blocks to external provider
        if block.status != 'confirmed':
            block.save()
            continue

        # Skip blocks owned by a different provider
        if block.external_provider and block.external_provider != connection.provider:
            block.save()
            continue

        event_payload = {
            'title': f"[FocusMate] {block.title}",
            'description': block.ai_reason or block.description or 'Scheduled via FocusMate AI',
            'start_iso': block.start_at.isoformat(),
            'end_iso': block.end_at.isoformat(),
            'timezone': block.timezone_name or 'UTC',
        }

        try:
            if not block.external_event_id:
                created = provider.create_event(access_token, event_payload)
                block.external_provider = connection.provider
                block.external_event_id = created.get('id', '')
                block.external_etag = created.get('etag', '')
                block.sync_status = 'synced'
                block.sync_error = ''
                block.last_synced_at = timezone.now()
                stats['created'] += 1
            else:
                remote_ev = remote_by_id.get(block.external_event_id)
                if remote_ev and remote_ev.get('status') == 'cancelled':
                    block.sync_status = 'deleted_remotely'
                    block.sync_error = 'Event was deleted on the external calendar.'
                    stats['conflicts'] += 1
                elif block.manually_modified and remote_ev and block.external_etag and remote_ev.get('etag') != block.external_etag:
                    # Do not silently overwrite if modified both locally and remotely
                    block.sync_status = 'conflict'
                    block.sync_error = 'Modified both locally and on external calendar.'
                    stats['conflicts'] += 1
                else:
                    updated = provider.update_event(access_token, block.external_event_id, event_payload)
                    block.external_etag = updated.get('etag', block.external_etag)
                    block.sync_status = 'synced'
                    block.sync_error = ''
                    block.manually_modified = False
                    block.last_synced_at = timezone.now()
                    stats['updated'] += 1
        except CalendarProviderError as exc:
            block.sync_status = 'error'
            block.sync_error = exc.message[:300]
            stats['errors'] += 1

        block.save()

    connection.last_synced_at = timezone.now()
    connection.last_sync_error = ''
    connection.save(update_fields=['last_synced_at', 'last_sync_error', 'updated_at'])

    return {
        'provider': connection.provider,
        'stats': stats,
        'remote_events_count': len(remote_events),
        'remote_events': remote_events,
    }
