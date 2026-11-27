from .google import GoogleCalendarProvider
from .outlook import OutlookCalendarProvider
from .base import CalendarProviderError


def get_calendar_provider(provider_name):
    if provider_name == 'google':
        return GoogleCalendarProvider()
    if provider_name == 'outlook':
        return OutlookCalendarProvider()
    raise CalendarProviderError(f"Unsupported calendar provider: {provider_name}", status_code=400)
