"""
FocusMate AI - Module 12 Organization & Billing Signals.
Bridges SeatAssignment to billing EntitlementGrants so licensed students receive org seats.
"""

from django.db.models.signals import post_save
from django.dispatch import receiver
from django.utils import timezone
from .models import SeatAssignment
from billing.models import EntitlementGrant
from billing.constants import FEATURE_KEYS


@receiver(post_save, sender=SeatAssignment)
def handle_seat_assignment_grant(sender, instance, created, **kwargs):
    """
    Synchronizes organization seat license to the student's EntitlementGrants.
    """
    if created and not instance.revoked_at:
        # Assign entitlement grant for org seat
        expires = instance.license.expires_at
        EntitlementGrant.objects.create(
            user=instance.user,
            source='org_seat',
            plan_code='org_seat',
            starts_at=timezone.now(),
            ends_at=expires,
            note=f"Org Seat: {instance.license.organization.name}"
        )
    elif instance.revoked_at:
        # Revoke active grants sourced from this org seat
        EntitlementGrant.objects.filter(
            user=instance.user,
            source='org_seat',
            ends_at__gt=timezone.now()
        ).update(ends_at=timezone.now())
