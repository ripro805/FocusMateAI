from django.contrib import admin
from django.contrib.auth import get_user_model
from .models import Profile, CalibrationProfile, DeviceSession

User = get_user_model()


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ('email', 'is_staff', 'is_active', 'email_verified_at', 'age_confirmed_at', 'date_joined')
    search_fields = ('email',)
    list_filter = ('is_staff', 'is_active')


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'display_name', 'language', 'plan', 'role', 'daily_goal_minutes')
    search_fields = ('user__email', 'display_name')


@admin.register(CalibrationProfile)
class CalibrationProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'version', 'updated_at')
    search_fields = ('user__email',)


@admin.register(DeviceSession)
class DeviceSessionAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'ua_family', 'is_active', 'last_used_at', 'created_at')
    search_fields = ('user__email', 'ua_family', 'session_family_id')
    list_filter = ('is_active', 'created_at')
