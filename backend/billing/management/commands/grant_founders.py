"""
FocusMate AI - Grant Founders Management Command.
Grants promotional admin study passes to early beta users registered before a specified date.
Idempotent and safe to run with --dry-run.
"""

from datetime import datetime
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils import timezone
from billing.models import EntitlementGrant
from billing.services import calculate_grant_window, invalidate_entitlements_cache

User = get_user_model()


class Command(BaseCommand):
    help = "Grants founders entitlement pass to users registered before a date."

    def add_arguments(self, parser):
        parser.add_argument('--months', type=int, default=3, help="Number of months to grant (default: 3)")
        parser.add_argument('--before', type=str, default='2026-11-21', help="Cutoff registration date (YYYY-MM-DD)")
        parser.add_argument('--dry-run', action='store_true', help="Preview grants without persisting")

    def handle(self, *args, **options):
        months = options['months']
        before_str = options['before']
        dry_run = options['dry_run']
        period_days = months * 30

        try:
            cutoff = datetime.strptime(before_str, '%Y-%m-%d').date()
        except ValueError:
            self.stderr.write("Invalid date format. Use YYYY-MM-DD.")
            return

        now = timezone.now()
        users = User.objects.filter(date_joined__date__lte=cutoff)
        total_granted = 0

        for user in users:
            # Idempotency check: does user already have an active founder grant?
            existing = EntitlementGrant.objects.filter(
                user=user,
                source='admin_grant',
                note__icontains='Founder'
            ).first()

            if existing:
                continue

            last_grant = EntitlementGrant.objects.filter(
                user=user,
                ends_at__gt=now
            ).order_by('-ends_at').first()

            starts_at, ends_at = calculate_grant_window(
                last_grant.ends_at if last_grant else None,
                now,
                period_days
            )

            if not dry_run:
                EntitlementGrant.objects.create(
                    user=user,
                    source='admin_grant',
                    plan_code='founder_pass',
                    starts_at=starts_at,
                    ends_at=ends_at,
                    note=f"Founder Pass ({months} months)"
                )
                invalidate_entitlements_cache(user.id)
                if hasattr(user, 'profile'):
                    user.profile.plan = 'premium'
                    user.profile.save(update_fields=['plan'])

            total_granted += 1

        action_label = "Would grant" if dry_run else "Granted"
        self.stdout.write(f"{action_label} Founder Pass to {total_granted} qualifying users.")
