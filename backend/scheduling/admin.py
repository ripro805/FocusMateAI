from django.contrib import admin
from .models import CalendarConnection, ScheduledBlock


@admin.register(CalendarConnection)
class CalendarConnectionAdmin(admin.ModelAdmin):
    list_display = ('user', 'provider', 'account_email', 'status', 'last_synced_at')
    readonly_fields = ('encrypted_access_token', 'encrypted_refresh_token')


@admin.register(ScheduledBlock)
class ScheduledBlockAdmin(admin.ModelAdmin):
    list_display = ('title', 'user', 'start_at', 'end_at', 'source', 'status', 'sync_status', 'has_conflict')
    list_filter = ('source', 'status', 'sync_status', 'has_conflict')
