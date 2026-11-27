"""
FocusMate AI - Module 14 Base Calendar Provider Contract
"""


class CalendarProviderError(Exception):
    def __init__(self, message, status_code=500, is_auth_revoked=False):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.is_auth_revoked = is_auth_revoked


class BaseCalendarProvider:
    provider_name = 'base'

    def get_authorize_url(self, state, redirect_uri):
        raise NotImplementedError

    def exchange_code(self, code, redirect_uri):
        """Returns dict: { access_token, refresh_token, expires_in, account_email, scopes }"""
        raise NotImplementedError

    def refresh_access_token(self, refresh_token):
        """Returns dict: { access_token, refresh_token (optional), expires_in }"""
        raise NotImplementedError

    def revoke_token(self, token):
        """Best-effort token revocation on disconnect."""
        return True

    def list_events(self, access_token, time_min_iso, time_max_iso):
        """Returns list of normalized dicts: { id, etag, summary, start_iso, end_iso, status }"""
        raise NotImplementedError

    def create_event(self, access_token, event_payload):
        """Returns dict: { id, etag }"""
        raise NotImplementedError

    def update_event(self, access_token, external_event_id, event_payload):
        """Returns dict: { id, etag }"""
        raise NotImplementedError

    def delete_event(self, access_token, external_event_id):
        """Deletes or cancels an external event."""
        raise NotImplementedError
