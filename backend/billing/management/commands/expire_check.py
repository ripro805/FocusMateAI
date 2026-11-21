"""
FocusMate AI - Expire Check Management Command.
Sanity check reporting on active, expiring, and expired entitlements.
"""

from datetime import timedelta
from django.core.management.base import BaseCommand
from django.utils import timezone
from billing.models import EntitlementGrant


class Command(BaseCommand):
    help = "Sanity audit of active and recently expired entitlement grants."

    def handle(self, *args, **options):
        now = timezone.now()
        active_count = EntitlementGrant.objects.filter(ends_at__gt=now).values('user').distinct().count()
        expiring_24h = EntitlementGrant.objects.filter(
            ends_at__gt=now,
            ends_at__lte=now + timedelta(hours=24)
        ).values('user').distinct().count()
        expired_7d = EntitlementGrant.objects.filter(
            ends_at__lte=now,
            ends_at__gte=now - timedelta(days=7)
        ).values('user').distinct().count()

        self.stdout.write("--- FocusMate AI Billing Sanity Report ---")
        self.stdout.write(f"Active Premium Users: {active_count}")
        self.stdout.write(f"Expiring within 24h:  {expiring_24h}")
        self.stdout.write(f"Expired in last 7d:   {expired_7d}")
