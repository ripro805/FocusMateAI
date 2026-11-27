from django.urls import path
from .views import (
    CalendarConnectionsListView,
    CalendarOAuthAuthorizeView,
    CalendarOAuthCallbackView,
    CalendarDisconnectView,
    CalendarSyncView,
)

urlpatterns = [
    path('connections/', CalendarConnectionsListView.as_view(), name='calendar-connections'),
    path('oauth/<str:provider_name>/authorize/', CalendarOAuthAuthorizeView.as_view(), name='calendar-oauth-authorize'),
    path('oauth/<str:provider_name>/callback/', CalendarOAuthCallbackView.as_view(), name='calendar-oauth-callback'),
    path('connections/<str:provider_name>/disconnect/', CalendarDisconnectView.as_view(), name='calendar-disconnect'),
    path('connections/<str:provider_name>/sync/', CalendarSyncView.as_view(), name='calendar-sync'),
]
