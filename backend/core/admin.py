from django.contrib import admin
from .models import AppConfig, ClientError, Feedback, DetectionFeedback


@admin.register(AppConfig)
class AppConfigAdmin(admin.ModelAdmin):
    list_display = ('id', 'maintenance_mode', 'coach_enabled', 'social_enabled', 'signup_enabled', 'min_app_version', 'updated_at')


@admin.register(ClientError)
class ClientErrorAdmin(admin.ModelAdmin):
    list_display = ('fingerprint', 'message', 'count', 'app_version', 'ua_family', 'last_seen_at')
    search_fields = ('fingerprint', 'message')
    readonly_fields = ('first_seen_at', 'last_seen_at')


@admin.register(Feedback)
class FeedbackAdmin(admin.ModelAdmin):
    list_display = ('category', 'user', 'app_version', 'created_at')
    list_filter = ('category', 'created_at')
    search_fields = ('message',)
    readonly_fields = ('created_at',)


@admin.register(DetectionFeedback)
class DetectionFeedbackAdmin(admin.ModelAdmin):
    list_display = ('alert_type', 'verdict', 'alert_level', 'sensitivity', 'reading_mode', 'created_at')
    list_filter = ('alert_type', 'verdict', 'sensitivity', 'reading_mode')
    readonly_fields = ('created_at',)
