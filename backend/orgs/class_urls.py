from django.urls import path
from .views import (
    ClassroomListCreateView,
    ClassroomDetailView,
    ClassroomJoinView,
    ClassroomRosterView,
    ClassroomEnrollmentConsentView,
    ClassroomCohortAnalyticsView,
    ClassroomStudentSummaryView,
    ClassroomStudyHallView,
    ClassroomAnnouncementListCreateView,
)

urlpatterns = [
    path('', ClassroomListCreateView.as_view(), name='class-list-create'),
    path('join/', ClassroomJoinView.as_view(), name='class-join'),
    path('<uuid:class_id>/', ClassroomDetailView.as_view(), name='class-detail'),
    path('<uuid:class_id>/roster/', ClassroomRosterView.as_view(), name='class-roster'),
    path('<uuid:class_id>/enrollment/', ClassroomEnrollmentConsentView.as_view(), name='class-enrollment-consent'),
    path('<uuid:class_id>/cohort/', ClassroomCohortAnalyticsView.as_view(), name='class-cohort'),
    path('<uuid:class_id>/students/<int:student_id>/summary/', ClassroomStudentSummaryView.as_view(), name='class-student-summary'),
    path('<uuid:class_id>/hall/', ClassroomStudyHallView.as_view(), name='class-study-hall'),
    path('<uuid:class_id>/announcements/', ClassroomAnnouncementListCreateView.as_view(), name='class-announcements'),
]
