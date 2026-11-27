from django.urls import path
from .views import (
    RegisterView,
    LoginView,
    CookieTokenRefreshView,
    LogoutView,
    VerifyEmailView,
    ResendVerificationView,
    PasswordResetRequestView,
    PasswordResetConfirmView,
    DeviceSessionsListView,
    DeviceSessionDetailView,
    LogoutAllDevicesView,
    MeView,
    MeSettingsView,
    MeCalibrationView,
    ChangePasswordView,
    ExportDataView,
    DeleteAccountView,
)
from .profile_views import (
    StudentProfileListCreateView,
    StudentProfileDetailView,
    StudentProfileActivateView,
    StudentProfileSummaryView,
)

urlpatterns = [
    # Auth endpoints
    path('auth/register/', RegisterView.as_view(), name='auth-register'),
    path('auth/login/', LoginView.as_view(), name='auth-login'),
    path('auth/refresh/', CookieTokenRefreshView.as_view(), name='auth-refresh'),
    path('auth/logout/', LogoutView.as_view(), name='auth-logout'),
    path('auth/verify-email/', VerifyEmailView.as_view(), name='auth-verify-email'),
    path('auth/resend-verification/', ResendVerificationView.as_view(), name='auth-resend-verification'),
    path('auth/password-reset/', PasswordResetRequestView.as_view(), name='auth-password-reset'),
    path('auth/password-reset-confirm/', PasswordResetConfirmView.as_view(), name='auth-password-reset-confirm'),
    path('auth/sessions/', DeviceSessionsListView.as_view(), name='auth-device-sessions-list'),
    path('auth/sessions/<uuid:id>/', DeviceSessionDetailView.as_view(), name='auth-device-session-detail'),
    path('auth/logout-all/', LogoutAllDevicesView.as_view(), name='auth-logout-all'),

    # User profile & account endpoints
    path('me/', MeView.as_view(), name='me-profile'),
    path('me/settings/', MeSettingsView.as_view(), name='me-settings'),
    path('me/calibration/', MeCalibrationView.as_view(), name='me-calibration'),
    path('me/change-password/', ChangePasswordView.as_view(), name='me-change-password'),
    path('me/export/', ExportDataView.as_view(), name='me-export-data'),
    path('me/delete/', DeleteAccountView.as_view(), name='me-delete-account'),

    # Module 17 Multi-Profile Support
    path('profiles/', StudentProfileListCreateView.as_view(), name='student-profile-list-create'),
    path('profiles/<uuid:profile_id>/', StudentProfileDetailView.as_view(), name='student-profile-detail'),
    path('profiles/<uuid:profile_id>/activate/', StudentProfileActivateView.as_view(), name='student-profile-activate'),
    path('profiles/<uuid:profile_id>/summary/', StudentProfileSummaryView.as_view(), name='student-profile-summary'),
]
