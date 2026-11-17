from datetime import timedelta
from django.core.management.base import BaseCommand
from django.utils import timezone
from core.models import DetectionFeedback


class Command(BaseCommand):
    help = 'Purges detection feedback older than 180 days (retention policy).'

    def handle(self, *args, **options):
        cutoff = timezone.now() - timedelta(days=180)
        deleted, _ = DetectionFeedback.objects.filter(created_at__lt=cutoff).delete()
        self.stdout.write(self.style.SUCCESS(f"Purged {deleted} detection feedback entries older than {cutoff.date()}"))
