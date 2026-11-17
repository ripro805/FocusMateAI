from datetime import timedelta
from django.core.management.base import BaseCommand
from django.utils import timezone
from core.models import ClientError


class Command(BaseCommand):
    help = 'Purges client error logs older than 30 days.'

    def handle(self, *args, **options):
        cutoff = timezone.now() - timedelta(days=30)
        deleted, _ = ClientError.objects.filter(last_seen_at__lt=cutoff).delete()
        self.stdout.write(self.style.SUCCESS(f"Purged {deleted} client error records older than {cutoff.date()}"))
