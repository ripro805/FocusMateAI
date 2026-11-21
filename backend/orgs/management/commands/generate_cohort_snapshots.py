"""
Management command to precompute and archive weekly cohort snapshots for all classrooms.
"""

from datetime import timedelta
from django.core.management.base import BaseCommand
from django.utils import timezone
from orgs.models import Classroom, WeeklyCohortSnapshot
from orgs.rules import aggregate_class_week


class Command(BaseCommand):
    help = "Generate K-Anonymized weekly cohort snapshots for active classrooms"

    def handle(self, *args, **options):
        today = timezone.localdate()
        week_start = today - timedelta(days=today.weekday() + 7)  # Previous full week Monday

        classrooms = Classroom.objects.filter(is_active=True)
        count = 0

        for classroom in classrooms:
            data = aggregate_class_week(classroom, week_start)
            WeeklyCohortSnapshot.objects.update_or_create(
                classroom=classroom,
                week_start=week_start,
                defaults={
                    "student_count": data.get("student_count", 0),
                    "k_anonymity_satisfied": data.get("k_anonymity_satisfied", False),
                    "total_study_seconds": data.get("total_study_seconds", 0),
                    "avg_focus_score": data.get("avg_focus_score", 0.0),
                    "metrics_json": data,
                }
            )
            count += 1

        self.stdout.write(self.style.SUCCESS(f"Successfully generated snapshots for {count} classrooms."))
