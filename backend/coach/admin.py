from django.contrib import admin
from .models import CoachConsent, CoachReport, CoachUsage, CoachGlobalUsage


@admin.register(CoachConsent)
class CoachConsentAdmin(admin.ModelAdmin):
    list_display = ('user', 'consent_version', 'is_active', 'consented_at', 'revoked_at')
    readonly_fields = ('user', 'consent_version', 'consented_at', 'revoked_at')

    def has_add_permission(self, request):
        return False


@admin.register(CoachReport)
class CoachReportAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'kind', 'source', 'model_name', 'period_key', 'created_at', 'feedback')
    list_filter = ('kind', 'source', 'created_at')
    search_fields = ('user__email', 'period_key')
    readonly_fields = (
        'id', 'user', 'kind', 'period_key', 'input_hash', 'prompt_version',
        'output', 'source', 'model_name', 'input_tokens', 'output_tokens',
        'latency_ms', 'feedback', 'created_at'
    )

    def has_add_permission(self, request):
        return False


@admin.register(CoachUsage)
class CoachUsageAdmin(admin.ModelAdmin):
    list_display = ('user', 'date', 'kind', 'count')
    list_filter = ('kind', 'date')
    readonly_fields = ('user', 'date', 'kind', 'count')

    def has_add_permission(self, request):
        return False


@admin.register(CoachGlobalUsage)
class CoachGlobalUsageAdmin(admin.ModelAdmin):
    list_display = ('date', 'tokens')
    readonly_fields = ('date', 'tokens')

    def has_add_permission(self, request):
        return False
