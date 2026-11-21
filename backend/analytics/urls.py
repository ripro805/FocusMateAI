"""
FocusMate AI - Analytics URL Routing
Endpoints under /api/v1/analytics/
"""
from django.urls import path
from .views import (
    OverviewView,
    DailyView,
    StateSplitView,
    HourlyView,
    WeekdayHourView,
    HeatmapView,
    SubjectsView,
    DurationBucketsView,
    SessionTimelineView,
    InsightsView,
    WeeklyReportView,
    PhoneView,
    WebView,
)

urlpatterns = [
    path('overview/', OverviewView.as_view(), name='analytics-overview'),
    path('daily/', DailyView.as_view(), name='analytics-daily'),
    path('state-split/', StateSplitView.as_view(), name='analytics-state-split'),
    path('hourly/', HourlyView.as_view(), name='analytics-hourly'),
    path('weekday-hour/', WeekdayHourView.as_view(), name='analytics-weekday-hour'),
    path('heatmap/', HeatmapView.as_view(), name='analytics-heatmap'),
    path('subjects/', SubjectsView.as_view(), name='analytics-subjects'),
    path('duration-buckets/', DurationBucketsView.as_view(), name='analytics-duration-buckets'),
    path('session/<uuid:pk>/timeline/', SessionTimelineView.as_view(), name='analytics-session-timeline'),
    path('insights/', InsightsView.as_view(), name='analytics-insights'),
    path('weekly-report/', WeeklyReportView.as_view(), name='analytics-weekly-report'),
    path('phone/', PhoneView.as_view(), name='analytics-phone'),
    path('web/', WebView.as_view(), name='analytics-web'),
]
