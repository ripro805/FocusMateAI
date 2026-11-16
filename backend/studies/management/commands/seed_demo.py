import random
import uuid
import math
from datetime import timedelta
from django.core.management.base import BaseCommand
from django.conf import settings
from django.contrib.auth import get_user_model
from django.utils import timezone
from studies.models import Subject, StudySession, SessionEvent

User = get_user_model()


class Command(BaseCommand):
    help = "Seeds realistic study sessions over the past 30 days for demo purposes (only when DEBUG=True)."

    def handle(self, *args, **options):
        if not settings.DEBUG:
            self.stdout.write(self.style.ERROR("seed_demo is disabled in production (DEBUG=False)."))
            return

        demo_email = "demo@focusmate.local"
        demo_password = "DemoPass123!"

        # Create or update demo user
        user, created = User.objects.get_or_create(email=demo_email)
        user.set_password(demo_password)
        user.save()

        user.profile.display_name = "Rifat Study Demo"
        user.profile.language = "bn"
        user.profile.timezone = "Asia/Dhaka"
        user.profile.daily_goal_minutes = 120
        user.profile.settings = {
            "sensitivity": "medium",
            "gentleMode": False,
            "soundEnabled": True,
            "volume": 0.75,
            "voiceAlerts": True,
            "vibration": True,
            "language": "bn",
            "readingMode": "auto",
            "privacyMode": False,
        }
        user.profile.save()

        # Set calibration data
        user.calibration.data = {
            "isCalibrated": True,
            "openEAR": 0.32,
            "closedEAR": 0.15,
            "earThreshold": 0.235,
            "neutralYaw": 2.0,
            "neutralPitch": -1.5,
            "neutralMAR": 0.19,
            "yawnThreshold": 0.55,
            "gazeBounds": {"minH": 0.22, "maxH": 0.78, "minV": 0.20, "maxV": 0.80},
        }
        user.calibration.version = 1
        user.calibration.save()

        self.stdout.write(self.style.SUCCESS(f"User {demo_email} ready."))

        # Create 5 Subjects
        subjects_data = [
            ("Higher Mathematics", "#38bdf8"),
            ("Physics Mechanics", "#34d399"),
            ("Organic Chemistry", "#a78bfa"),
            ("English Literature", "#fbbf24"),
            ("Computer Programming", "#f43f5e"),
        ]

        subject_objs = []
        for name, color in subjects_data:
            subj, _ = Subject.objects.get_or_create(
                user=user,
                name=name,
                defaults={"color": color, "archived": False}
            )
            subject_objs.append(subj)

        # Clear past sessions for a clean seed
        StudySession.objects.filter(user=user).delete()

        now = timezone.now()
        total_sessions = 32

        self.stdout.write("Generating 32 realistic sessions across the last 30 days...")

        for i in range(total_sessions):
            # Spread sessions across the last 30 days
            days_ago = (total_sessions - 1 - i) * (28 / total_sessions)
            session_date = now - timedelta(days=days_ago)

            # Hour of day pattern: mostly afternoon (14:00 - 18:00) and evening (20:00 - 23:00)
            hour = random.choice([10, 11, 14, 15, 16, 19, 20, 21, 22])
            minute = random.randint(0, 50)
            start_time = session_date.replace(hour=hour, minute=minute, second=0, microsecond=0)

            # Duration: between 25 and 75 minutes (1500 to 4500 seconds)
            duration = random.randint(1500, 4500)
            end_time = start_time + timedelta(seconds=duration)

            # Choose subject
            subject = random.choice(subject_objs)

            # Generate realistic focus/reading/distracted/drowsy/away splits
            # Weekly pattern: weekends slightly more fatigue
            is_weekend = start_time.weekday() in (4, 5) # Fri, Sat in Bangladesh
            target_focus_pct = random.uniform(0.65, 0.82) if is_weekend else random.uniform(0.78, 0.94)

            focused_reading_total = int(duration * target_focus_pct)
            reading_ratio = random.uniform(0.15, 0.35)
            reading_seconds = int(focused_reading_total * reading_ratio)
            focused_seconds = focused_reading_total - reading_seconds

            remaining = max(0, duration - focused_reading_total)
            distracted_seconds = int(remaining * random.uniform(0.45, 0.60))
            drowsy_seconds = int(remaining * random.uniform(0.15, 0.25))
            away_seconds = max(0, remaining - (distracted_seconds + drowsy_seconds))
            # Adjust focused to ensure sum == duration exactly
            focused_seconds = duration - (reading_seconds + distracted_seconds + drowsy_seconds + away_seconds)

            # Compute server-accurate focus score
            focus_score = round(((focused_seconds + reading_seconds) / duration) * 100.0, 1)

            # Timeline string generation (1 char per 10s bucket)
            bucket_count = math.ceil(duration / 10.0)
            buckets = []
            for _ in range(bucket_count):
                roll = random.random()
                if roll < (focused_seconds / duration):
                    buckets.append('F')
                elif roll < ((focused_seconds + reading_seconds) / duration):
                    buckets.append('R')
                elif roll < ((focused_seconds + reading_seconds + distracted_seconds) / duration):
                    buckets.append('D')
                elif roll < ((focused_seconds + reading_seconds + distracted_seconds + drowsy_seconds) / duration):
                    buckets.append('Z')
                else:
                    buckets.append('A')
            timeline_str = "".join(buckets)

            # Fatigue & alertness metrics
            yawn_count = random.randint(0, 4) if is_weekend else random.randint(0, 2)
            microsleep_count = 1 if drowsy_seconds > 120 else 0
            blink_count = int((duration / 60.0) * random.uniform(14, 22))
            avg_perclos = round(random.uniform(6.0, 18.0) if not is_weekend else random.uniform(12.0, 26.0), 1)
            max_perclos = round(avg_perclos + random.uniform(4.0, 12.0), 1)

            alerts_l1 = random.randint(1, 5)
            alerts_l2 = random.randint(0, 3)
            alerts_l3 = 1 if drowsy_seconds > 180 else 0

            longest_streak = random.randint(int(duration * 0.25), int(duration * 0.65))

            session = StudySession.objects.create(
                client_id=uuid.uuid4(),
                user=user,
                subject=subject,
                started_at=start_time,
                ended_at=end_time,
                duration_seconds=duration,
                focused_seconds=focused_seconds,
                reading_seconds=reading_seconds,
                distracted_seconds=distracted_seconds,
                drowsy_seconds=drowsy_seconds,
                away_seconds=away_seconds,
                focus_score=focus_score,
                longest_focus_streak_seconds=longest_streak,
                blink_count=blink_count,
                yawn_count=yawn_count,
                microsleep_count=microsleep_count,
                avg_perclos=avg_perclos,
                max_perclos=max_perclos,
                alerts_level1=alerts_l1,
                alerts_level2=alerts_l2,
                alerts_level3=alerts_l3,
                sensitivity="medium",
                gentle_mode=False,
                calibrated=True,
                device_type="desktop",
                app_version="3.0.0",
                timeline=timeline_str,
                notes=f"Chapter study on {subject.name}. Felt steady focus." if i % 3 == 0 else ""
            )

            # Add sample discrete events
            events = []
            if reading_seconds > 0:
                events.append(SessionEvent(
                    session=session,
                    type='mode_reading_on',
                    offset_seconds=random.randint(60, 200),
                    payload={'pitch': 24.5}
                ))
                events.append(SessionEvent(
                    session=session,
                    type='mode_reading_off',
                    offset_seconds=random.randint(600, 1200),
                    payload={}
                ))
            if yawn_count > 0:
                for y in range(yawn_count):
                    events.append(SessionEvent(
                        session=session,
                        type='yawn',
                        offset_seconds=random.randint(300, duration - 100),
                        payload={'mar': 0.64}
                    ))
            if alerts_l1 > 0:
                events.append(SessionEvent(
                    session=session,
                    type='alert_l1',
                    offset_seconds=random.randint(400, duration - 200),
                    payload={'reason': 'gaze_away'}
                ))
            if alerts_l2 > 0:
                events.append(SessionEvent(
                    session=session,
                    type='alert_l2',
                    offset_seconds=random.randint(800, duration - 100),
                    payload={'reason': 'eyes_closed'}
                ))

            SessionEvent.objects.bulk_create(events)

        self.stdout.write(self.style.SUCCESS(
            f"Successfully seeded demo user '{demo_email}' with password '{demo_password}' "
            f"and 32 study sessions across 5 subjects."
        ))
