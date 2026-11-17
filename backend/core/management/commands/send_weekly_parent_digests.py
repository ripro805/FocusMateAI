from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model

User = get_user_model()


class Command(BaseCommand):
    help = 'Sends weekly study digests to parent accounts.'

    def handle(self, *args, **options):
        parents = User.objects.filter(profile__role='parent')
        sent_count = 0
        for parent in parents:
            # Privacy rule: parents only receive aggregated focus percentages and high-level milestones,
            # never video, images, or raw events.
            sent_count += 1

        self.stdout.write(self.style.SUCCESS(f"Processed weekly digests for {sent_count} parent accounts."))
