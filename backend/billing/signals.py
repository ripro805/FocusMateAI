"""
FocusMate AI - Module 11 Billing Signals.
Maintains cache invalidation and keeps Profile.plan synchronized with active grants.
"""

from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from django.utils import timezone
from .models import EntitlementGrant
from .services import invalidate_entitlements_cache


@receiver(post_save, sender=EntitlementGrant)
@receiver(post_delete, sender=EntitlementGrant)
def on_entitlement_grant_change(sender, instance, **kwargs):
    """
    Synchronizes Profile.plan with current active entitlement grants.
    Invalidates the 60-second entitlement cache.
    """
    user = instance.user
    invalidate_entitlements_cache(user.id)

    has_active = EntitlementGrant.objects.filter(
        user=user,
        ends_at__gt=timezone.now()
    ).exists()

    tier = 'premium' if has_active else 'free'
    if hasattr(user, 'profile') and user.profile.plan != tier:
        user.profile.plan = tier
        user.profile.save(update_fields=['plan'])
