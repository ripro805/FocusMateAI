"""
FocusMate AI - Module 17 Active Student Profile Context & IDOR Guards
Strictly validates profile ownership on the server before scoping any queryset.
"""

import uuid
from django.db.models import Q
from rest_framework.exceptions import PermissionDenied
from .models import StudentProfile


def ensure_default_student_profile(user):
    """
    Ensures the account has a default StudentProfile mirroring its base Profile.
    """
    existing = StudentProfile.objects.filter(owner=user, is_default=True).first()
    if existing:
        return existing

    base_profile = getattr(user, 'profile', None)
    display_name = (
        (base_profile.display_name if base_profile else '')
        or user.email.split('@')[0]
    )
    default_sp = StudentProfile.objects.create(
        owner=user,
        display_name=display_name[:100],
        avatar='🎓',
        is_default=True,
        daily_goal_minutes=getattr(base_profile, 'daily_goal_minutes', 120) or 120,
        timezone=getattr(base_profile, 'timezone', 'Asia/Dhaka') or 'Asia/Dhaka',
        language=getattr(base_profile, 'language', 'bn') or 'bn',
        settings=dict(getattr(base_profile, 'settings', {}) or {}),
    )
    if base_profile and not base_profile.active_student_profile_id:
        base_profile.active_student_profile = default_sp
        base_profile.save(update_fields=['active_student_profile'])
    return default_sp


def resolve_active_student_profile(request):
    """
    Resolves and authorizes the active StudentProfile for the authenticated user.
    Checks X-FocusMate-Profile-Id header first (rejecting unauthorized IDs with 403),
    then falls back to user.profile.active_student_profile.
    """
    user = getattr(request, 'user', None)
    if not user or not user.is_authenticated:
        return None

    header_id = request.headers.get('X-FocusMate-Profile-Id')
    if header_id:
        try:
            parsed = uuid.UUID(str(header_id).strip())
        except ValueError:
            raise PermissionDenied("Invalid active profile identifier.")
        sp = StudentProfile.objects.filter(id=parsed, owner=user).first()
        if not sp:
            raise PermissionDenied("You do not have permission to access this student profile.")
        return sp

    base_profile = getattr(user, 'profile', None)
    if base_profile and base_profile.active_student_profile_id:
        sp = base_profile.active_student_profile
        if sp.owner_id == user.id:
            return sp
    return None


def scope_queryset_to_profile(qs, active_profile):
    """
    Isolates a user-owned queryset to the active StudentProfile.
    Backward compatible: when active_profile is None, returns qs unchanged;
    when active_profile is_default, includes legacy null-profile records.
    """
    if active_profile is None:
        return qs
    if active_profile.is_default:
        return qs.filter(Q(student_profile=active_profile) | Q(student_profile__isnull=True))
    return qs.filter(student_profile=active_profile)
