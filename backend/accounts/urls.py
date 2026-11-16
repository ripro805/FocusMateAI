from django.urls import path
from .views import (
    RegisterView,
    LoginView,
    CookieTokenRefreshView,
    LogoutView,
    MeView,
    MeSettingsView,
    MeCalibrationView,
    ChangePasswordView,
    ExportDataView,
    DeleteAccountView,
)

urlpatterns = [
    # Auth endpoints
    path('auth/register/', RegisterView.as_view(), name='auth-register'),
    path('auth/login/', LoginView.as_view(), name='auth-login'),
    path('auth/refresh/', CookieTokenRefreshView.as_view(), name='auth-refresh'),
    path('auth/logout/', LogoutView.as_view(), name='auth-logout'),

    # User profile & account endpoints
    path('me/', MeView.as_view(), name='me-profile'),
    path('me/settings/', MeSettingsView.as_view(), name='me-settings'),
    path('me/calibration/', MeCalibrationView.as_view(), name='me-calibration'),
    path('me/change-password/', ChangePasswordView.as_view(), name='me-change-password'),
    path('me/export/', ExportDataView.as_view(), name='me-export-data'),
    path('me/delete/', DeleteAccountView.as_view(), name='me-delete-account'),
]
