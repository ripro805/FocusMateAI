"""
FocusMate AI - Module 14 Outlook / Microsoft Graph Calendar OAuth 2.0 Adapter
"""

import json
import os
import urllib.parse
import urllib.request
import urllib.error
from .base import BaseCalendarProvider, CalendarProviderError

MS_AUTH_URL = 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize'
MS_TOKEN_URL = 'https://login.microsoftonline.com/common/oauth2/v2.0/token'
MS_GRAPH_EVENTS = 'https://graph.microsoft.com/v1.0/me/events'
MS_GRAPH_CALVIEW = 'https://graph.microsoft.com/v1.0/me/calendarview'
MS_SCOPES = 'Calendars.ReadWrite offline_access User.Read'


class OutlookCalendarProvider(BaseCalendarProvider):
    provider_name = 'outlook'

    def _get_client_credentials(self):
        client_id = os.environ.get('OUTLOOK_CALENDAR_CLIENT_ID', '')
        client_secret = os.environ.get('OUTLOOK_CALENDAR_CLIENT_SECRET', '')
        if not client_id or not client_secret:
            raise CalendarProviderError(
                'Outlook / Microsoft Graph OAuth credentials are not configured on the server.',
                status_code=503,
            )
        return client_id, client_secret

    def get_authorize_url(self, state, redirect_uri):
        client_id, _ = self._get_client_credentials()
        params = {
            'client_id': client_id,
            'redirect_uri': redirect_uri,
            'response_type': 'code',
            'scope': MS_SCOPES,
            'response_mode': 'query',
            'state': state,
        }
        return f"{MS_AUTH_URL}?{urllib.parse.urlencode(params)}"

    def _post_form(self, url, data):
        encoded = urllib.parse.urlencode(data).encode('utf-8')
        req = urllib.request.Request(url, data=encoded, method='POST')
        req.add_header('Content-Type', 'application/x-www-form-urlencoded')
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                return json.loads(resp.read().decode('utf-8'))
        except urllib.error.HTTPError as exc:
            body = exc.read().decode('utf-8', errors='ignore')
            is_revoked = exc.code in (400, 401) and ('invalid_grant' in body or 'AADSTS' in body)
            raise CalendarProviderError(
                f"Microsoft OAuth error ({exc.code}).",
                status_code=exc.code,
                is_auth_revoked=is_revoked,
            )
        except Exception as exc:
            raise CalendarProviderError(f"Microsoft OAuth network error: {exc}", status_code=502)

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
                f"Microsoft Graph API error ({exc.code}).",
                status_code=exc.code,
                is_auth_revoked=is_revoked,
            )
        except Exception as exc:
            raise CalendarProviderError(f"Microsoft Graph network error: {exc}", status_code=502)

    def exchange_code(self, code, redirect_uri):
        client_id, client_secret = self._get_client_credentials()
        res = self._post_form(MS_TOKEN_URL, {
            'code': code,
            'client_id': client_id,
            'client_secret': client_secret,
            'redirect_uri': redirect_uri,
            'grant_type': 'authorization_code',
            'scope': MS_SCOPES,
        })
        return {
            'access_token': res.get('access_token', ''),
            'refresh_token': res.get('refresh_token', ''),
            'expires_in': res.get('expires_in', 3600),
            'scopes': res.get('scope', MS_SCOPES),
            'account_email': '',
        }

    def refresh_access_token(self, refresh_token):
        client_id, client_secret = self._get_client_credentials()
        res = self._post_form(MS_TOKEN_URL, {
            'refresh_token': refresh_token,
            'client_id': client_id,
            'client_secret': client_secret,
            'grant_type': 'refresh_token',
            'scope': MS_SCOPES,
        })
        return {
            'access_token': res.get('access_token', ''),
            'refresh_token': res.get('refresh_token'),
            'expires_in': res.get('expires_in', 3600),
        }

    def list_events(self, access_token, time_min_iso, time_max_iso):
        params = urllib.parse.urlencode({
            'startDateTime': time_min_iso,
            'endDateTime': time_max_iso,
        })
        res = self._api_request(f"{MS_GRAPH_CALVIEW}?{params}", access_token)
        events = []
        for item in res.get('value', []):
            start_dt = (item.get('start') or {}).get('dateTime')
            end_dt = (item.get('end') or {}).get('dateTime')
            if start_dt and end_dt:
                events.append({
                    'id': item.get('id', ''),
                    'etag': item.get('@odata.etag', ''),
                    'summary': item.get('subject', 'Busy'),
                    'start_iso': start_dt if start_dt.endswith('Z') else f"{start_dt}Z",
                    'end_iso': end_dt if end_dt.endswith('Z') else f"{end_dt}Z",
                    'status': 'cancelled' if item.get('isCancelled') else 'confirmed',
                })
        return events

    def create_event(self, access_token, event_payload):
        body = {
            'subject': event_payload['title'],
            'body': {'contentType': 'Text', 'content': event_payload.get('description', '')},
            'start': {'dateTime': event_payload['start_iso'], 'timeZone': event_payload.get('timezone', 'UTC')},
            'end': {'dateTime': event_payload['end_iso'], 'timeZone': event_payload.get('timezone', 'UTC')},
        }
        res = self._api_request(MS_GRAPH_EVENTS, access_token, method='POST', payload=body)
        return {'id': res.get('id', ''), 'etag': res.get('@odata.etag', '')}

    def update_event(self, access_token, external_event_id, event_payload):
        body = {
            'subject': event_payload['title'],
            'body': {'contentType': 'Text', 'content': event_payload.get('description', '')},
            'start': {'dateTime': event_payload['start_iso'], 'timeZone': event_payload.get('timezone', 'UTC')},
            'end': {'dateTime': event_payload['end_iso'], 'timeZone': event_payload.get('timezone', 'UTC')},
        }
        url = f"{MS_GRAPH_EVENTS}/{urllib.parse.quote(external_event_id)}"
        res = self._api_request(url, access_token, method='PATCH', payload=body)
        return {'id': res.get('id', external_event_id), 'etag': res.get('@odata.etag', '')}

    def delete_event(self, access_token, external_event_id):
        url = f"{MS_GRAPH_EVENTS}/{urllib.parse.quote(external_event_id)}"
        try:
            self._api_request(url, access_token, method='DELETE')
        except CalendarProviderError as exc:
            if exc.status_code != 404:
                raise
