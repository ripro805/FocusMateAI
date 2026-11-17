from django.core.management.base import BaseCommand
from accounts.models import User
from gamification.services import GamificationService


class Command(BaseCommand):
    help = "Recomputes XP ledger rows, levels, streaks, and badges for one or all users from scratch."

    def add_arguments(self, parser):
        parser.add_argument('--user', type=str, help="Email of specific user to recompute")

    def handle(self, *args, **options):
        email = options.get('user')
        if email:
            users = User.objects.filter(email=email)
            if not users.exists():
                self.stderr.write(f"User with email '{email}' not found.")
                return
        else:
            users = User.objects.all()

        count = 0
        for u in users:
            service = GamificationService(u)
            state = service.recompute_user()
            self.stdout.write(
                f"Recomputed {u.email}: Level {state['level_info']['level']}, "
                f"Total XP: {state['total_xp']}, Streak: {state['streak_info']['current_streak']}d, "
                f"Earned Badges: {sum(1 for b in state['badges'] if b['earned'])}"
            )
            count += 1

        self.stdout.write(self.style.SUCCESS(f"Successfully recomputed gamification for {count} user(s)."))
