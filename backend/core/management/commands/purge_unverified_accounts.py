from datetime import timedelta
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils import timezone

User = get_user_model()


class Command(BaseCommand):
    help = 'Purges accounts unverified for > 7 days that have no study sessions saved.'

    def handle(self, *args, **options):
        cutoff = timezone.now() - timedelta(days=7)
        unverified = User.objects.filter(
            email_verified_at__isnull=True,
            date_joined__lt=cutoff,
            is_staff=False,
            is_superuser=False,
            sessions__isnull=True,
        ).distinct()

        count = unverified.count()
        unverified.delete()
        self.stdout.write(self.style.SUCCESS(f"Purged {count} abandoned unverified accounts registered before {cutoff.date()}"))
