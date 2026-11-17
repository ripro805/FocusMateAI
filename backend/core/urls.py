from django.urls import path
from .views import (
    HealthCheckView,
    ReadinessView,
    VersionView,
    RemoteConfigView,
    ClientErrorView,
    FeedbackView,
    DetectionFeedbackView,
    OpsStatsView,
)

urlpatterns = [
    # Probes and info
    path('health/', HealthCheckView.as_view(), name='health-check'),
    path('ready/', ReadinessView.as_view(), name='readiness-probe'),
    path('version/', VersionView.as_view(), name='version-info'),

    # v1 Operations, Configuration & Feedback
    path('v1/config/', RemoteConfigView.as_view(), name='remote-config'),
    path('v1/client-errors/', ClientErrorView.as_view(), name='client-errors'),
    path('v1/feedback/', FeedbackView.as_view(), name='feedback'),
    path('v1/feedback/detection/', DetectionFeedbackView.as_view(), name='detection-feedback'),
    path('v1/ops/stats/', OpsStatsView.as_view(), name='ops-stats'),
]
