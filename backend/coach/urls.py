"""
FocusMate AI - Coach API URL Configuration
"""

from django.urls import path
from . import views

urlpatterns = [
    path('status/', views.CoachStatusView.as_view(), name='coach-status'),
    path('consent-info/', views.CoachConsentInfoView.as_view(), name='coach-consent-info'),
    path('consent/', views.CoachConsentActionView.as_view(), name='coach-consent'),
    path('weekly-plan/', views.WeeklyPlanView.as_view(), name='coach-weekly-plan'),
    path('debrief/<str:session_id>/', views.SessionDebriefView.as_view(), name='coach-debrief'),
    path('ask/', views.AskCoachView.as_view(), name='coach-ask'),
    path('reports/', views.CoachReportsListView.as_view(), name='coach-reports-list'),
    path('reports/<uuid:report_id>/feedback/', views.CoachFeedbackView.as_view(), name='coach-feedback'),
    path('data/', views.CoachDataDeleteView.as_view(), name='coach-data-delete'),
    path('predictions/', views.PredictionsView.as_view(), name='coach-predictions'),
    path('task-recommendations/', views.TaskRecommendationsView.as_view(), name='coach-task-recommendations'),
    path('health/', views.CoachHealthView.as_view(), name='coach-health'),
]
