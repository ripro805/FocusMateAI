"""
FocusMate AI - Module 14 Google Calendar OAuth 2.0 & REST Adapter
"""

import json
import os
import urllib.parse
import urllib.request
import urllib.error
from .base import BaseCalendarProvider, CalendarProviderError

GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token'
GOOGLE_REVOKE_URL = 'https://oauth2.googleapis.com/revoke'
GOOGLE_CALENDAR_API = 'https://www.googleapis.com/calendar/v3/calendars/primary/events'
GOOGLE_SCOPES = 'https://www.googleapis.com/auth/calendar.events'


class GoogleCalendarProvider(BaseCalendarProvider):
    provider_name = 'google'

    def _get_client_credentials(self):
        client_id = os.environ.get('GOOGLE_CALENDAR_CLIENT_ID', '')
        client_secret = os.environ.get('GOOGLE_CALENDAR_CLIENT_SECRET', '')
        if not client_id or not client_secret:
            raise CalendarProviderError(
                'Google Calendar OAuth credentials are not configured on the server.',
                status_code=503,
            )
        return client_id, client_secret

    def get_authorize_url(self, state, redirect_uri):
        client_id, _ = self._get_client_credentials()
        params = {
            'client_id': client_id,
            'redirect_uri': redirect_uri,
            'response_type': 'code',
            'scope': GOOGLE_SCOPES,
            'access_type': 'offline',
            'prompt': 'consent',
            'state': state,
        }
        return f"{GOOGLE_AUTH_URL}?{urllib.parse.urlencode(params)}"

    def _post_form(self, url, data):
        encoded = urllib.parse.urlencode(data).encode('utf-8')
        req = urllib.request.Request(url, data=encoded, method='POST')
        req.add_header('Content-Type', 'application/x-www-form-urlencoded')
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                return json.loads(resp.read().decode('utf-8'))
        except urllib.error.HTTPError as exc:
            body = exc.read().decode('utf-8', errors='ignore')
            is_revoked = exc.code in (400, 401) and 'invalid_grant' in body
            raise CalendarProviderError(
                f"Google OAuth error ({exc.code}).",
                status_code=exc.code,
                is_auth_revoked=is_revoked,
            )
        except Exception as exc:
            raise CalendarProviderError(f"Google OAuth network error: {exc}", status_code=502)

    def _api_request(self, url, access_token, method='GET', payload=None):
        data = json.dumps(payload).encode('utf-8') if payload is not None else None
        req = urllib.request.Request(url, data=data, method=method)
        req.add_header('Authorization', f'Bearer {access_token}')
        if payload is not None:
            req.add_header('Content-Type', 'application/json')
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                raw = resp.read().decode('utf-8')
                return json.loads(raw) if raw else {}
        except urllib.error.HTTPError as exc:
            is_revoked = exc.code == 401
            raise CalendarProviderError(
                f"Google Calendar API error ({exc.code}).",
                status_code=exc.code,
                is_auth_revoked=is_revoked,
            )
        except Exception as exc:
            raise CalendarProviderError(f"Google Calendar network error: {exc}", status_code=502)

    def exchange_code(self, code, redirect_uri):
        client_id, client_secret = self._get_client_credentials()
        res = self._post_form(GOOGLE_TOKEN_URL, {
            'code': code,
            'client_id': client_id,
            'client_secret': client_secret,
            'redirect_uri': redirect_uri,
            'grant_type': 'authorization_code',
        })
        return {
            'access_token': res.get('access_token', ''),
            'refresh_token': res.get('refresh_token', ''),
            'expires_in': res.get('expires_in', 3600),
            'scopes': res.get('scope', GOOGLE_SCOPES),
            'account_email': '',
        }

    def refresh_access_token(self, refresh_token):
        client_id, client_secret = self._get_client_credentials()
        res = self._post_form(GOOGLE_TOKEN_URL, {
            'refresh_token': refresh_token,
            'client_id': client_id,
            'client_secret': client_secret,
            'grant_type': 'refresh_token',
        })
        return {
            'access_token': res.get('access_token', ''),
            'refresh_token': res.get('refresh_token'),
            'expires_in': res.get('expires_in', 3600),
        }

    def revoke_token(self, token):
        if not token:
            return True
        try:
            self._post_form(GOOGLE_REVOKE_URL, {'token': token})
        except CalendarProviderError:
            pass
        return True

    def list_events(self, access_token, time_min_iso, time_max_iso):
        params = urllib.parse.urlencode({
            'timeMin': time_min_iso,
            'timeMax': time_max_iso,
            'singleEvents': 'true',
            'orderBy': 'startTime',
        })
        res = self._api_request(f"{GOOGLE_CALENDAR_API}?{params}", access_token)
        events = []
        for item in res.get('items', []):
            start_obj = item.get('start', {})
            end_obj = item.get('end', {})
            start_iso = start_obj.get('dateTime') or start_obj.get('date')
            end_iso = end_obj.get('dateTime') or end_obj.get('date')
            if start_iso and end_iso:
                events.append({
                    'id': item.get('id', ''),
                    'etag': item.get('etag', ''),
                    'summary': item.get('summary', 'Busy'),
                    'start_iso': start_iso,
                    'end_iso': end_iso,
                    'status': item.get('status', 'confirmed'),
                })
        return events

    def create_event(self, access_token, event_payload):
        body = {
            'summary': event_payload['title'],
            'description': event_payload.get('description', ''),
            'start': {'dateTime': event_payload['start_iso'], 'timeZone': event_payload.get('timezone', 'UTC')},
            'end': {'dateTime': event_payload['end_iso'], 'timeZone': event_payload.get('timezone', 'UTC')},
        }
        res = self._api_request(GOOGLE_CALENDAR_API, access_token, method='POST', payload=body)
        return {'id': res.get('id', ''), 'etag': res.get('etag', '')}

    def update_event(self, access_token, external_event_id, event_payload):
        body = {
            'summary': event_payload['title'],
            'description': event_payload.get('description', ''),
            'start': {'dateTime': event_payload['start_iso'], 'timeZone': event_payload.get('timezone', 'UTC')},
            'end': {'dateTime': event_payload['end_iso'], 'timeZone': event_payload.get('timezone', 'UTC')},
        }
        url = f"{GOOGLE_CALENDAR_API}/{urllib.parse.quote(external_event_id)}"
        res = self._api_request(url, access_token, method='PATCH', payload=body)
        return {'id': res.get('id', external_event_id), 'etag': res.get('etag', '')}

    def delete_event(self, access_token, external_event_id):
        url = f"{GOOGLE_CALENDAR_API}/{urllib.parse.quote(external_event_id)}"
        try:
            self._api_request(url, access_token, method='DELETE')
        except CalendarProviderError as exc:
            if exc.status_code not in (404, 410):
                raise
