from django.contrib import admin
from .models import (
    Organization,
    OrgMember,
    OrgInvite,
    Classroom,
    ClassTeacher,
    Enrollment,
    Announcement,
    StudyHall,
    ViewAudit,
    SeatLicense,
    SeatAssignment,
    WeeklyCohortSnapshot,
)


@admin.register(Organization)
class OrganizationAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug', 'billing_contact_email', 'license_seats', 'created_at')
    search_fields = ('name', 'slug', 'billing_contact_email')


@admin.register(OrgMember)
class OrgMemberAdmin(admin.ModelAdmin):
    list_display = ('user', 'organization', 'role', 'joined_at')
    list_filter = ('role', 'organization')


@admin.register(Classroom)
class ClassroomAdmin(admin.ModelAdmin):
    list_display = ('name', 'code', 'organization', 'subject', 'grade_level', 'is_active', 'created_at')
    search_fields = ('name', 'code')
    list_filter = ('is_active', 'organization')


@admin.register(Enrollment)
class EnrollmentAdmin(admin.ModelAdmin):
    list_display = ('student', 'classroom', 'consent_level', 'student_pseudonym', 'is_active', 'enrolled_at')
    list_filter = ('consent_level', 'is_active', 'classroom')


@admin.register(ViewAudit)
class ViewAuditAdmin(admin.ModelAdmin):
    list_display = ('viewer', 'target_student', 'classroom', 'reason', 'timestamp')
    readonly_fields = ('viewer', 'target_student', 'classroom', 'reason', 'ip_hash', 'timestamp')

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False


@admin.register(SeatLicense)
class SeatLicenseAdmin(admin.ModelAdmin):
    list_display = ('organization', 'total_seats', 'expires_at', 'created_at')


@admin.register(SeatAssignment)
class SeatAssignmentAdmin(admin.ModelAdmin):
    list_display = ('user', 'license', 'assigned_at', 'revoked_at')


@admin.register(WeeklyCohortSnapshot)
class WeeklyCohortSnapshotAdmin(admin.ModelAdmin):
    list_display = ('classroom', 'week_start', 'student_count', 'k_anonymity_satisfied', 'avg_focus_score')
    list_filter = ('k_anonymity_satisfied', 'classroom')
