from django.urls import path
from .views import (
    SubjectListCreateView,
    SubjectDetailView,
    StudySessionListCreateView,
    StudySessionBulkCreateView,
    StudySessionDetailView,
    StudySessionExportCSVView,
    StudySessionTodaySummaryView,
)

urlpatterns = [
    # Subjects
    path('subjects/', SubjectListCreateView.as_view(), name='subject-list-create'),
    path('subjects/<int:pk>/', SubjectDetailView.as_view(), name='subject-detail'),

    # Sessions
    path('sessions/', StudySessionListCreateView.as_view(), name='session-list-create'),
    path('sessions/bulk/', StudySessionBulkCreateView.as_view(), name='session-bulk-create'),
    path('sessions/export.csv', StudySessionExportCSVView.as_view(), name='session-export-csv'),
    path('sessions/today/', StudySessionTodaySummaryView.as_view(), name='session-today-summary'),
    path('sessions/<uuid:pk>/', StudySessionDetailView.as_view(), name='session-detail'),
]
