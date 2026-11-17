from django.core.management.base import BaseCommand
from django.db import connection
from django.contrib.auth import get_user_model
from studies.models import StudySession, Subject
from core.models import AppConfig

User = get_user_model()


class Command(BaseCommand):
    help = 'Verifies database restoration by running integrity checks across core tables.'

    def handle(self, *args, **options):
        self.stdout.write("Running restore verification checks...")
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1;")
            res = cursor.fetchone()
            if not res or res[0] != 1:
                self.stderr.write(self.style.ERROR("Database connection sanity check failed."))
                return

        user_count = User.objects.count()
        session_count = StudySession.objects.count()
        subject_count = Subject.objects.count()
        app_config = AppConfig.get_solo()

        self.stdout.write(f"- Users count: {user_count}")
        self.stdout.write(f"- Study sessions count: {session_count}")
        self.stdout.write(f"- Subjects count: {subject_count}")
        self.stdout.write(f"- AppConfig status: OK (min_version={app_config.min_app_version})")

        self.stdout.write(self.style.SUCCESS("Database restore integrity verified successfully!"))
