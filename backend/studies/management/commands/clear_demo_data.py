from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from accounts.models import User
from studies.management.commands.seed_demo_data import DEMO_EMAIL_DOMAIN


class Command(BaseCommand):
    help = "Safely remove ONLY @demo.focusmate.local demo users and their isolated records. Development/test only."

    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError(
                "Refusing to run clear_demo_data when DEBUG=False. "
                "Demo data cleanup is restricted to development and test environments."
            )

        with transaction.atomic():
            demo_users = User.objects.filter(email__endswith=DEMO_EMAIL_DOMAIN)
            user_count = demo_users.count()
            if user_count == 0:
                self.stdout.write(self.style.WARNING("No demo users found. Nothing to delete."))
                return

            deleted_total, _ = demo_users.delete()

        self.stdout.write(
            self.style.SUCCESS(
                f"Removed {user_count} demo user(s) ({deleted_total} total cascaded objects). "
                "Real user accounts were untouched."
            )
        )
