from datetime import timedelta
from django.core.management.base import BaseCommand
from django.utils import timezone
from coach.models import CoachReport


class Command(BaseCommand):
    help = 'Purges Coach reports older than N days (default 90 days).'

    def add_arguments(self, parser):
        parser.add_argument(
            '--older-than-days',
            type=int,
            default=90,
            help='Purge reports older than this number of days (default: 90)'
        )

    def handle(self, *args, **options):
        days = options['older_than_days']
        cutoff = timezone.now() - timedelta(days=days)

        count, _ = CoachReport.objects.filter(created_at__lt=cutoff).delete()
        self.stdout.write(
            self.style.SUCCESS(f"Successfully purged {count} Coach reports older than {days} days.")
        )
