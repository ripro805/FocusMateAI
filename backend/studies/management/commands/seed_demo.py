"""
FocusMate AI - Extended Demo Seed Command (Module 4)
Generates 60 days of realistic study sessions for demo@focusmate.local with planted patterns:
- Strong focus between 8:00 AM - 11:00 AM
- Drowsy / low-energy window after 3:00 PM (15:00 - 18:00)
- Higher Mathematics as the weakest subject vs Physics/Programming
- 25-45 minute sessions as the sweet spot
- Clear weekly rhythm with occasional rest days
- Real discrete events (yawns, microsleeps, smart alerts)
"""
import random
import uuid
import math
from datetime import datetime, timedelta, time
from zoneinfo import ZoneInfo
from django.core.management.base import BaseCommand
from django.conf import settings
from django.contrib.auth import get_user_model
from studies.models import Subject, StudySession, SessionEvent

User = get_user_model()


class Command(BaseCommand):
    help = "Seeds 60 days of realistic study sessions with planted patterns for Module 4 analytics demo."

    def handle(self, *args, **options):
        if not settings.DEBUG:
            self.stdout.write(self.style.ERROR("seed_demo is disabled in production (DEBUG=False)."))
            return

        demo_email = "demo@focusmate.local"
        demo_password = "DemoPass123!"
        tz = ZoneInfo("Asia/Dhaka")

        # 1. Ensure user exists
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

        # Calibration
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

        self.stdout.write(self.style.SUCCESS(f"User {demo_email} profile prepared."))

        # 2. Subjects Setup
        subjects_data = [
            ("Higher Mathematics", "#F59E0B"),     # Weakest subject (~55-62% score)
            ("Physics Mechanics", "#3B82F6"),      # Strong subject (~85-92% score)
            ("Computer Programming", "#06B6D4"),   # Strong subject (~86-94% score)
            ("Organic Chemistry", "#10B981"),      # Moderate subject (~74-82% score)
            ("English Literature", "#A78BFA"),     # Moderate subject (~75-80% score)
        ]

        subject_map = {}
        for name, color in subjects_data:
            subj, _ = Subject.objects.get_or_create(
                user=user,
                name=name,
                defaults={"color": color, "archived": False}
            )
            subj.color = color
            subj.save()
            subject_map[name] = subj

        # Clear existing sessions for clean seed
        StudySession.objects.filter(user=user).delete()

        # 3. Generate 60 Days of Data
        now_local = datetime.now(tz)
        today = now_local.date()

        self.stdout.write("Generating 60 days of patterned study sessions...")

        random.seed(42)  # Deterministic seed for reproducible patterns

        sessions_to_create = []
        events_to_create = []

        total_sessions_created = 0

        # Loop from 59 days ago to today
        for days_ago in range(59, -1, -1):
            target_date = today - timedelta(days=days_ago)
            weekday = target_date.weekday()  # 0=Monday, 6=Sunday

            # Skip some days to create realistic calendar gaps (e.g. 1 out of 4 days rest)
            if weekday == 6 and (days_ago % 2 == 0):
                continue  # Skip some Sundays
            if weekday == 3 and (days_ago % 5 == 0):
                continue  # Skip occasional Thursdays

            # Decide how many sessions today (1 to 3)
            num_sessions = random.choices([1, 2, 3], weights=[30, 50, 20])[0]

            # Available slots today
            slots = []
            # Morning slot: 8am - 11am (Strong focus)
            if random.random() < 0.75:
                morning_hour = random.choice([8, 9, 10])
                slots.append((morning_hour, "morning"))
            # Afternoon slot: 3pm - 6pm (Drowsy / Low Energy)
            if random.random() < 0.65:
                afternoon_hour = random.choice([15, 16, 17])
                slots.append((afternoon_hour, "afternoon"))
            # Evening slot: 8pm - 10pm (Normal)
            if len(slots) < num_sessions and random.random() < 0.60:
                evening_hour = random.choice([20, 21])
                slots.append((evening_hour, "evening"))

            slots = slots[:num_sessions]

            for hour, slot_type in slots:
                minute = random.randint(0, 40)
                start_dt = datetime.combine(target_date, time(hour, minute), tzinfo=tz)

                # Duration logic:
                # 25-45m is the sweet spot
                # occasional >60m to exhibit long session fatigue
                if slot_type == "morning":
                    # Sweet spot length
                    duration_sec = random.choice([1800, 2100, 2400, 2700])  # 30-45m
                    # Mornings: Physics, Programming, Math
                    subj_name = random.choice(["Physics Mechanics", "Computer Programming", "Higher Mathematics"])
                elif slot_type == "afternoon":
                    # Afternoon: sometimes long session (fatigue test) or normal
                    duration_sec = random.choice([2400, 3600, 4200, 4800])  # 40m - 80m
                    subj_name = random.choice(["Higher Mathematics", "Organic Chemistry", "English Literature"])
                else:
                    duration_sec = random.choice([1500, 1800, 2700, 3600])
                    subj_name = random.choice(["Computer Programming", "Physics Mechanics", "Organic Chemistry"])

                end_dt = start_dt + timedelta(seconds=duration_sec)
                subject = subject_map[subj_name]

                # Focus Score calculation based on planted rules:
                # 1. Morning (8-11am): 85-95%
                # 2. Afternoon (3-6pm): 50-65% (Drowsy!)
                # 3. Evening: 75-85%
                # 4. Math penalty: -12% focus score
                # 5. Long session (>60m): -15% focus score drop
                if slot_type == "morning":
                    target_score = random.uniform(86.0, 95.0)
                elif slot_type == "afternoon":
                    target_score = random.uniform(50.0, 62.0)
                else:
                    target_score = random.uniform(75.0, 85.0)

                if subj_name == "Higher Mathematics":
                    target_score -= 10.0  # Math weakness

                if duration_sec > 3600:
                    target_score -= 12.0  # Long session fatigue drop

                target_score = max(40.0, min(96.0, target_score))

                # Break down seconds into states: focused, reading, distracted, drowsy, away
                focused_time = int(duration_sec * (target_score / 100.0))
                remaining = duration_sec - focused_time

                # Split focused_time into focused and reading
                reading_share = random.uniform(0.15, 0.30)
                reading_sec = int(focused_time * reading_share)
                focused_sec = focused_time - reading_sec

                if slot_type == "afternoon":
                    # High drowsy
                    drowsy_sec = int(remaining * random.uniform(0.60, 0.85))
                    distracted_sec = remaining - drowsy_sec
                else:
                    # Low drowsy, mostly distracted
                    drowsy_sec = int(remaining * random.uniform(0.10, 0.25))
                    distracted_sec = remaining - drowsy_sec

                away_sec = 0
                # Exact balance
                focused_sec = duration_sec - (reading_sec + distracted_sec + drowsy_sec)

                # Generate 10-second timeline string
                num_buckets = math.ceil(duration_sec / 10)
                f_buckets = math.floor(focused_sec / 10)
                r_buckets = math.floor(reading_sec / 10)
                d_buckets = math.floor(distracted_sec / 10)
                z_buckets = math.floor(drowsy_sec / 10)
                remaining_buckets = num_buckets - (f_buckets + r_buckets + d_buckets + z_buckets)
                f_buckets += remaining_buckets

                timeline = ("F" * f_buckets) + ("R" * r_buckets) + ("D" * d_buckets) + ("Z" * z_buckets)
                timeline = timeline[:num_buckets]

                # Longest streak
                longest_streak = min(duration_sec, int(focused_time * random.uniform(0.5, 0.85)))

                # Blinks & Yawns
                minutes = duration_sec / 60
                blinks = int(minutes * random.uniform(14, 22))

                if slot_type == "afternoon" or drowsy_sec > 600:
                    yawns = random.randint(3, 7)
                    microsleeps = random.randint(1, 3)
                    l1 = random.randint(2, 5)
                    l2 = random.randint(1, 3)
                    l3 = 1 if duration_sec > 2700 else 0
                else:
                    yawns = random.randint(0, 1)
                    microsleeps = 0
                    l1 = random.randint(0, 1)
                    l2 = 0
                    l3 = 0

                computed_score = round(((focused_sec + reading_sec) / duration_sec) * 100, 1)

                session = StudySession(
                    id=uuid.uuid4(),
                    client_id=uuid.uuid4(),
                    user=user,
                    subject=subject,
                    started_at=start_dt,
                    ended_at=end_dt,
                    duration_seconds=duration_sec,
                    focused_seconds=focused_sec,
                    reading_seconds=reading_sec,
                    distracted_seconds=distracted_sec,
                    drowsy_seconds=drowsy_sec,
                    away_seconds=0,
                    focus_score=computed_score,
                    longest_focus_streak_seconds=longest_streak,
                    blink_count=blinks,
                    yawn_count=yawns,
                    microsleep_count=microsleeps,
                    avg_perclos=round(drowsy_sec / duration_sec * 0.4, 4),
                    max_perclos=round(min(1.0, (drowsy_sec / duration_sec * 0.6) + 0.1), 4),
                    alerts_level1=l1,
                    alerts_level2=l2,
                    alerts_level3=l3,
                    sensitivity="medium",
                    gentle_mode=False,
                    calibrated=True,
                    device_type="desktop",
                    app_version="1.4.0",
                    timeline=timeline,
                    notes=f"{subj_name} deep work session ({slot_type})",
                )
                sessions_to_create.append(session)
                total_sessions_created += 1

                # Events
                if yawns > 0:
                    for y_i in range(yawns):
                        events_to_create.append(SessionEvent(
                            session=session,
                            type="yawn",
                            offset_seconds=random.randint(300, max(301, duration_sec - 100)),
                            payload={"mar": round(random.uniform(0.65, 0.85), 2)}
                        ))
                if microsleeps > 0:
                    for m_i in range(microsleeps):
                        events_to_create.append(SessionEvent(
                            session=session,
                            type="microsleep",
                            offset_seconds=random.randint(1200, max(1201, duration_sec - 50)),
                            payload={"ear": round(random.uniform(0.08, 0.14), 2)}
                        ))
                if l3 > 0:
                    # Late alert after 45m
                    events_to_create.append(SessionEvent(
                        session=session,
                        type="alert_l3",
                        offset_seconds=min(duration_sec - 60, random.randint(2800, 3600)),
                        payload={"reason": "persistent_drowsy"}
                    ))

        # Bulk save
        StudySession.objects.bulk_create(sessions_to_create)
        SessionEvent.objects.bulk_create(events_to_create)

        self.stdout.write(self.style.SUCCESS(
            f"Successfully seeded {total_sessions_created} patterned sessions and {len(events_to_create)} events across 60 days for {demo_email}."
        ))
