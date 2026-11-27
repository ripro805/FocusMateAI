"""
FocusMate AI URL Configuration
Module 3: Authentication, Session Sync & Privacy Engine
"""
from django.contrib import admin
from django.urls import path, include
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    # Admin
    path('admin/', admin.site.urls),

    # Legacy & Health check endpoint
    path('api/', include('core.urls')),

    # Module 3 & 4 & 5 REST API (v1)
    path('api/v1/', include('accounts.urls')),
    path('api/v1/', include('studies.urls')),
    path('api/v1/analytics/', include('analytics.urls')),
    path('api/v1/gamification/', include('gamification.urls')),
    path('api/v1/coach/', include('coach.urls')),
    path('api/v1/billing/', include('billing.urls')),
    path('api/v1/org/', include('orgs.urls')),
    path('api/v1/classes/', include('orgs.class_urls')),
    path('api/v1/scheduling/', include('scheduling.urls')),
    path('api/v1/calendar/', include('scheduling.calendar_urls')),

    # OpenAPI 3 Schema & Swagger UI
    path('api/v1/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/v1/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
]

handler404 = 'core.views.error_404'
handler500 = 'core.views.error_500'
