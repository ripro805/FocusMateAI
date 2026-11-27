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
from .task_views import (
    StudyTaskListCreateView,
    StudyTaskDetailView,
    SubtaskListCreateView,
    SubtaskDetailView,
    ChecklistItemListCreateView,
    ChecklistItemDetailView,
    TaskRemindersView,
)

urlpatterns = [
    # Subjects
    path('subjects/', SubjectListCreateView.as_view(), name='subject-list-create'),
    path('subjects/<int:pk>/', SubjectDetailView.as_view(), name='subject-detail'),

    # Module 13 Smart Task Planner
    path('tasks/', StudyTaskListCreateView.as_view(), name='task-list-create'),
    path('tasks/reminders/', TaskRemindersView.as_view(), name='task-reminders'),
    path('tasks/<uuid:pk>/', StudyTaskDetailView.as_view(), name='task-detail'),
    path('tasks/<uuid:task_id>/subtasks/', SubtaskListCreateView.as_view(), name='subtask-list-create'),
    path('tasks/<uuid:task_id>/subtasks/<uuid:subtask_id>/', SubtaskDetailView.as_view(), name='subtask-detail'),
    path('tasks/<uuid:task_id>/checklist/', ChecklistItemListCreateView.as_view(), name='checklist-list-create'),
    path('tasks/<uuid:task_id>/checklist/<uuid:item_id>/', ChecklistItemDetailView.as_view(), name='checklist-detail'),

    # Sessions
    path('sessions/', StudySessionListCreateView.as_view(), name='session-list-create'),
    path('sessions/bulk/', StudySessionBulkCreateView.as_view(), name='session-bulk-create'),
    path('sessions/export.csv', StudySessionExportCSVView.as_view(), name='session-export-csv'),
    path('sessions/today/', StudySessionTodaySummaryView.as_view(), name='session-today-summary'),
    path('sessions/<uuid:pk>/', StudySessionDetailView.as_view(), name='session-detail'),
]
