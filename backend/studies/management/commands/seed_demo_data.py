import math
import random
import uuid
from datetime import datetime, timedelta, time as dt_time
from zoneinfo import ZoneInfo

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from accounts.models import User, Profile, StudentProfile, CalibrationProfile
from analytics.services import AnalyticsService
from coach.constants import CURRENT_CONSENT_VERSION, PROMPT_VERSION
from coach.context import build_weekly_context
from coach.models import CoachConsent, CoachReport
from coach.services import CoachService
from gamification.models import GamificationStats, UserBadge, XPLedger
from gamification.services import GamificationService
from scheduling.models import ScheduledBlock
from studies.models import (
    SessionEvent,
    StudySession,
    StudyTask,
    Subject,
    Subtask,
    TaskChecklistItem,
)

DEMO_EMAIL_DOMAIN = "@demo.focusmate.local"
DEMO_DEFAULT_PASSWORD = "DemoFocus!2026"
DEMO_UUID_NS = uuid.UUID("8f4e2c1a-7b3d-4e90-9a12-5c6d7e8f9a01")


def demo_uuid(key: str) -> uuid.UUID:
    return uuid.uuid5(DEMO_UUID_NS, key)


DEMO_PERSONAS = [
    {
        "slug": "alex-morgan",
        "email": f"alex.morgan{DEMO_EMAIL_DOMAIN}",
        "display_name": "Alex Morgan",
        "avatar": "🚀",
        "pattern": "high_performer",
        "description": "Highly productive student — consistent routine, long deep-focus sessions, 85-95% focus.",
        "theme": "cyber-dark",
        "daily_goal_minutes": 180,
        "timezone": "Asia/Dhaka",
        "language": "en",
        "pomodoro_preset": "50/10",
        "peak_hours": [9, 10, 11, 15, 16],
        "active_days_prob": 0.90,
        "sessions_per_day": (2, 3),
        "duration_range": (2700, 4800),
        "focus_range": (0.83, 0.94),
        "distraction_bias": 0.05,
        "drowsy_bias": 0.03,
        "phone_prob": 0.15,
        "secondary_profile": ("Alex — Exam Sprint", "🎯", 210),
        "subjects": [
            ("Algorithms & Data Structures", "#06B6D4"),
            ("Linear Algebra", "#3B82F6"),
            ("Operating Systems", "#10B981"),
            ("Database Systems", "#8B5CF6"),
        ],
    },
    {
        "slug": "sarah-johnson",
        "email": f"sarah.johnson{DEMO_EMAIL_DOMAIN}",
        "display_name": "Sarah Johnson",
        "avatar": "📚",
        "pattern": "average",
        "description": "Average productivity — steady weekday habit, moderate focus (68-80%), occasional breaks.",
        "theme": "light-paper",
        "daily_goal_minutes": 120,
        "timezone": "Asia/Dhaka",
        "language": "en",
        "pomodoro_preset": "25/5",
        "peak_hours": [10, 14, 16, 19],
        "active_days_prob": 0.72,
        "sessions_per_day": (1, 2),
        "duration_range": (1800, 3300),
        "focus_range": (0.68, 0.81),
        "distraction_bias": 0.13,
        "drowsy_bias": 0.06,
        "phone_prob": 0.45,
        "secondary_profile": ("Sarah — Language Lab", "🗣️", 60),
        "subjects": [
            ("Microeconomics", "#F59E0B"),
            ("Business Statistics", "#3B82F6"),
            ("Academic Writing", "#EC4899"),
            ("Modern History", "#10B981"),
        ],
    },
    {
        "slug": "daniel-smith",
        "email": f"daniel.smith{DEMO_EMAIL_DOMAIN}",
        "display_name": "Daniel Smith",
        "avatar": "🎧",
        "pattern": "easily_distracted",
        "description": "Easily distracted — frequent phone/tab switches, shorter sessions, 45-62% focus.",
        "theme": "synthwave",
        "daily_goal_minutes": 90,
        "timezone": "Asia/Dhaka",
        "language": "en",
        "pomodoro_preset": "25/5",
        "peak_hours": [13, 15, 17, 20],
        "active_days_prob": 0.58,
        "sessions_per_day": (1, 2),
        "duration_range": (1200, 2400),
        "focus_range": (0.45, 0.62),
        "distraction_bias": 0.28,
        "drowsy_bias": 0.10,
        "phone_prob": 0.82,
        "secondary_profile": None,
        "subjects": [
            ("Web Engineering", "#06B6D4"),
            ("Digital Logic", "#F43F5E"),
            ("Physics I", "#F59E0B"),
            ("Technical Communication", "#A78BFA"),
        ],
    },
    {
        "slug": "emma-wilson",
        "email": f"emma.wilson{DEMO_EMAIL_DOMAIN}",
        "display_name": "Emma Wilson",
        "avatar": "🦉",
        "pattern": "night_owl",
        "description": "Night owl — peak concentration between 9 PM and 1 AM, calm deep reading sessions.",
        "theme": "warm-sepia",
        "daily_goal_minutes": 150,
        "timezone": "Asia/Dhaka",
        "language": "en",
        "pomodoro_preset": "50/10",
        "peak_hours": [21, 22, 23, 0],
        "active_days_prob": 0.80,
        "sessions_per_day": (1, 3),
        "duration_range": (2400, 4200),
        "focus_range": (0.77, 0.89),
        "distraction_bias": 0.08,
        "drowsy_bias": 0.07,
        "phone_prob": 0.25,
        "secondary_profile": None,
        "subjects": [
            ("Molecular Biology", "#10B981"),
            ("Organic Chemistry", "#F59E0B"),
            ("Cognitive Psychology", "#8B5CF6"),
            ("Research Methods", "#06B6D4"),
        ],
    },
    {
        "slug": "ryan-cooper",
        "email": f"ryan.cooper{DEMO_EMAIL_DOMAIN}",
        "display_name": "Ryan Cooper",
        "avatar": "📈",
        "pattern": "improving",
        "description": "Gradually improving — rose from ~52% focus 6 weeks ago to ~85% focus this week.",
        "theme": "cyber-dark",
        "daily_goal_minutes": 120,
        "timezone": "Asia/Dhaka",
        "language": "en",
        "pomodoro_preset": "25/5",
        "peak_hours": [8, 10, 16, 18],
        "active_days_prob": 0.78,
        "sessions_per_day": (1, 2),
        "duration_range": (1500, 3900),
        "focus_range": (0.52, 0.87),
        "distraction_bias": 0.18,
        "drowsy_bias": 0.08,
        "phone_prob": 0.50,
        "secondary_profile": None,
        "subjects": [
            ("Calculus II", "#3B82F6"),
            ("Software Design", "#06B6D4"),
            ("Discrete Mathematics", "#10B981"),
            ("Ethics in Computing", "#A78BFA"),
        ],
    },
]


def _build_timeline_and_splits(duration_seconds: int, target_focus: float, distraction_bias: float, drowsy_bias: float, prng: random.Random):
    """
    Build exact attention state seconds summing to duration_seconds and a matching
    10-second bucket timeline of length ceil(duration_seconds / 10).
    """
    reading_ratio = prng.uniform(0.08, 0.22)
    focused_ratio = max(0.20, target_focus - reading_ratio)
    reading_seconds = int(round(duration_seconds * reading_ratio))
    focused_seconds = int(round(duration_seconds * focused_ratio))

    remaining = max(0, duration_seconds - focused_seconds - reading_seconds)
    distracted_seconds = int(round(remaining * min(0.75, max(0.30, distraction_bias / max(0.05, distraction_bias + drowsy_bias)))))
    drowsy_seconds = int(round(remaining * 0.35)) if drowsy_bias > 0.04 else 0
    if distracted_seconds + drowsy_seconds > remaining:
        drowsy_seconds = max(0, remaining - distracted_seconds)
    away_seconds = max(0, remaining - distracted_seconds - drowsy_seconds)

    # Fix any rounding remainder in focused_seconds
    total = focused_seconds + reading_seconds + distracted_seconds + drowsy_seconds + away_seconds
    focused_seconds += duration_seconds - total

    buckets = math.ceil(duration_seconds / 10)
    f_b = round(buckets * (focused_seconds / duration_seconds))
    r_b = round(buckets * (reading_seconds / duration_seconds))
    d_b = round(buckets * (distracted_seconds / duration_seconds))
    z_b = round(buckets * (drowsy_seconds / duration_seconds))
    a_b = max(0, buckets - (f_b + r_b + d_b + z_b))
    while f_b + r_b + d_b + z_b + a_b < buckets:
        f_b += 1
    while f_b + r_b + d_b + z_b + a_b > buckets and f_b > 0:
        f_b -= 1

    chars = (["F"] * f_b) + (["R"] * r_b) + (["D"] * d_b) + (["Z"] * z_b) + (["A"] * a_b)
    prng.shuffle(chars)
    timeline = "".join(chars[:buckets])

    score = round(((focused_seconds + reading_seconds) / duration_seconds) * 100.0, 1)
    longest_streak = min(
        focused_seconds + reading_seconds,
        max(120, int(duration_seconds * prng.uniform(0.28, 0.62) * target_focus)),
    )

    return {
        "focused_seconds": focused_seconds,
        "reading_seconds": reading_seconds,
        "distracted_seconds": distracted_seconds,
        "drowsy_seconds": drowsy_seconds,
        "away_seconds": away_seconds,
        "focus_score": score,
        "longest_focus_streak_seconds": longest_streak,
        "timeline": timeline,
    }


class Command(BaseCommand):
    help = "Seed 45 days of realistic, isolated multi-user demo data (5 personas). Development/test only."

    def add_arguments(self, parser):
        parser.add_argument(
            "--days",
            type=int,
            default=45,
            help="Number of historical days to seed per user (default: 45, recommended: 30-60).",
        )
        parser.add_argument(
            "--reset",
            action="store_true",
            help="Delete existing @demo.focusmate.local users first before seeding.",
        )

    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError(
                "Refusing to run seed_demo_data when DEBUG=False. "
                "Demo data seeding is restricted to development and test environments."
            )

        days = max(14, min(90, int(options.get("days") or 45)))
        reset = bool(options.get("reset"))

        with transaction.atomic():
            if reset:
                deleted_count, _ = User.objects.filter(email__endswith=DEMO_EMAIL_DOMAIN).delete()
                self.stdout.write(self.style.WARNING(f"Reset: removed existing demo records ({deleted_count} objects)."))

            summary = []
            for persona in DEMO_PERSONAS:
                stats = self._seed_persona(persona, days=days)
                summary.append(stats)

        self.stdout.write(self.style.SUCCESS(f"\nDemo seeding complete ({days} days per user):"))
        for item in summary:
            self.stdout.write(
                f"  - {item['display_name']} ({item['email']}) [{item['pattern']}]: "
                f"{item['sessions']} sessions, {item['tasks']} tasks, "
                f"{item['blocks']} schedule blocks, Level {item['level']} ({item['xp']} XP)"
            )

    def _seed_persona(self, persona: dict, days: int) -> dict:
        prng = random.Random(f"focusmate-demo-{persona['slug']}")
        tz = ZoneInfo(persona["timezone"])
        now_local = datetime.now(tz)
        today = now_local.date()

        user, created = User.objects.get_or_create(
            email=persona["email"],
            defaults={"is_active": True, "email_verified_at": timezone.now()},
        )
        if created:
            user.set_password(DEMO_DEFAULT_PASSWORD)
            user.save()
        elif not user.email_verified_at:
            user.email_verified_at = timezone.now()
            user.save(update_fields=["email_verified_at"])

        profile, _ = Profile.objects.get_or_create(user=user)
        profile.display_name = persona["display_name"]
        profile.role = "student"
        profile.language = persona["language"]
        profile.coach_language = persona["language"]
        profile.daily_goal_minutes = persona["daily_goal_minutes"]
        profile.timezone = persona["timezone"]
        profile.plan = "free"
        profile.settings = {
            "theme": persona["theme"],
            "language": persona["language"],
            "sensitivity": "medium",
            "gentleMode": persona["pattern"] == "easily_distracted",
            "soundEnabled": True,
            "volume": 0.6,
            "pomodoroPreset": persona["pomodoro_preset"],
            "taskRemindersEnabled": True,
            "taskReminderHoursBefore": 24,
            "calendarAutoSync": False,
        }
        profile.save()

        # Student Profiles (Module 17)
        primary_sp, _ = StudentProfile.objects.get_or_create(
            owner=user,
            is_default=True,
            defaults={
                "display_name": persona["display_name"],
                "avatar": persona["avatar"],
                "daily_goal_minutes": persona["daily_goal_minutes"],
                "timezone": persona["timezone"],
                "language": persona["language"],
                "settings": {"theme": persona["theme"]},
            },
        )
        primary_sp.display_name = persona["display_name"]
        primary_sp.avatar = persona["avatar"]
        primary_sp.daily_goal_minutes = persona["daily_goal_minutes"]
        primary_sp.save()

        secondary_sp = None
        if persona.get("secondary_profile"):
            sec_name, sec_avatar, sec_goal = persona["secondary_profile"]
            secondary_sp, _ = StudentProfile.objects.get_or_create(
                owner=user,
                display_name=sec_name,
                defaults={
                    "avatar": sec_avatar,
                    "is_default": False,
                    "daily_goal_minutes": sec_goal,
                    "timezone": persona["timezone"],
                    "language": persona["language"],
                    "settings": {"theme": persona["theme"]},
                },
            )

        profile.active_student_profile = primary_sp
        profile.save(update_fields=["active_student_profile"])

        # Calibration Profile
        CalibrationProfile.objects.update_or_create(
            user=user,
            defaults={
                "data": {
                    "ear_baseline": round(prng.uniform(0.27, 0.31), 3),
                    "mar_baseline": round(prng.uniform(0.16, 0.21), 3),
                    "pitch_baseline": round(prng.uniform(-4.0, 2.0), 2),
                    "yaw_baseline": round(prng.uniform(-3.0, 3.0), 2),
                    "calibrated_at": (now_local - timedelta(days=days)).isoformat(),
                }
            },
        )

        # Subjects
        subjects = []
        for subj_name, color in persona["subjects"]:
            subj, _ = Subject.objects.get_or_create(
                user=user,
                name=subj_name,
                defaults={"color": color, "archived": False},
            )
            if subj.color != color:
                subj.color = color
                subj.save(update_fields=["color"])
            subjects.append(subj)

        # Tasks, Subtasks & Checklist Items (Module 13)
        tasks = self._seed_tasks(user, primary_sp, secondary_sp, subjects, today, now_local, persona["slug"])

        # Study Sessions & Events (45 days, idempotent via deterministic client_id)
        session_count = self._seed_sessions(
            user, primary_sp, secondary_sp, subjects, tasks, today, tz, days, persona, prng
        )

        for t in tasks:
            t.recalculate_focused_seconds()

        # Scheduled Blocks (Module 14)
        block_count = self._seed_schedule_blocks(user, primary_sp, tasks, subjects, today, tz, persona)

        # Gamification (Module 5)
        XPLedger.objects.filter(user=user).delete()
        UserBadge.objects.filter(user=user).delete()
        GamificationStats.objects.filter(user=user).delete()
        gamification_state = GamificationService(user).recompute_user()

        # Coach Consent & Demo Reports (Module 7)
        self._seed_coach(user, persona, today)

        level_info = gamification_state.get("level_info", {})
        return {
            "display_name": persona["display_name"],
            "email": persona["email"],
            "pattern": persona["pattern"],
            "sessions": session_count,
            "tasks": len(tasks),
            "blocks": block_count,
            "level": level_info.get("level", 1),
            "xp": gamification_state.get("total_xp", 0),
        }

    def _seed_tasks(self, user, primary_sp, secondary_sp, subjects, today, now_local, slug):
        task_specs = [
            {
                "key": "t1",
                "title": f"{subjects[0].name}: Core Problem Set",
                "description": "Solve graded practice exercises and verify edge cases.",
                "subject": subjects[0],
                "priority": "urgent",
                "category": "assignment",
                "status": "in_progress",
                "due_date": today,
                "estimated_minutes": 90,
                "subtasks": [("Review lecture notes", True), ("Complete exercises 1-5", True), ("Verify final proofs", False)],
                "checklist": [("Formula sheet ready", True), ("Submit PDF before 11 PM", False)],
                "profile": primary_sp,
            },
            {
                "key": "t2",
                "title": f"{subjects[1].name}: Midterm Concept Review",
                "description": "Synthesize key chapters and work through past exam papers.",
                "subject": subjects[1],
                "priority": "high",
                "category": "exam_prep",
                "status": "todo",
                "due_date": today + timedelta(days=2),
                "estimated_minutes": 120,
                "subtasks": [("Summarize Chapters 3-5", False), ("Timed 45-min mock quiz", False)],
                "checklist": [("Highlight weak topics", True), ("Check solutions key", False)],
                "profile": primary_sp,
            },
            {
                "key": "t3",
                "title": f"{subjects[2].name}: Lab Implementation",
                "description": "Build and test weekly lab module with clean documentation.",
                "subject": subjects[2],
                "priority": "medium",
                "category": "project",
                "status": "completed",
                "due_date": today - timedelta(days=3),
                "estimated_minutes": 75,
                "subtasks": [("Setup starter repo", True), ("Implement core logic", True), ("Run test suite", True)],
                "checklist": [("Code linted", True), ("README updated", True)],
                "profile": primary_sp,
            },
            {
                "key": "t4",
                "title": f"{subjects[3].name}: Weekly Reading & Flashcards",
                "description": "Active recall reading session with spaced-repetition notes.",
                "subject": subjects[3],
                "priority": "low",
                "category": "reading",
                "status": "todo",
                "due_date": today - timedelta(days=1),  # Overdue sample
                "estimated_minutes": 45,
                "subtasks": [("Read Chapter 7", True), ("Draft 15 flashcards", False)],
                "checklist": [("Quiet desk setup", True)],
                "profile": primary_sp,
            },
            {
                "key": "t5",
                "title": f"{subjects[0].name}: Weekly Revision Checkpoint",
                "description": "Consolidate tricky problems from this week.",
                "subject": subjects[0],
                "priority": "high",
                "category": "revision",
                "status": "completed",
                "due_date": today - timedelta(days=7),
                "estimated_minutes": 60,
                "subtasks": [("Re-solve missed questions", True), ("Tag error patterns", True)],
                "checklist": [("Log reflection note", True)],
                "profile": primary_sp,
            },
        ]

        if secondary_sp is not None:
            task_specs.append({
                "key": "t6_sec",
                "title": f"{subjects[1].name}: Secondary Profile Drill",
                "description": "Isolated sprint task under secondary student profile.",
                "subject": subjects[1],
                "priority": "medium",
                "category": "study",
                "status": "in_progress",
                "due_date": today + timedelta(days=1),
                "estimated_minutes": 50,
                "subtasks": [("Warm-up drill", True), ("Timed practice", False)],
                "checklist": [("No phone nearby", True)],
                "profile": secondary_sp,
            })

        created_tasks = []
        for spec in task_specs:
            tid = demo_uuid(f"{slug}:task:{spec['key']}")
            completed_at = (now_local - timedelta(days=2)) if spec["status"] == "completed" else None
            task, _ = StudyTask.objects.update_or_create(
                id=tid,
                defaults={
                    "user": user,
                    "student_profile": spec["profile"],
                    "subject": spec["subject"],
                    "title": spec["title"],
                    "description": spec["description"],
                    "priority": spec["priority"],
                    "category": spec["category"],
                    "status": spec["status"],
                    "due_date": spec["due_date"],
                    "estimated_minutes": spec["estimated_minutes"],
                    "completed_at": completed_at,
                },
            )
            for idx, (st_title, st_done) in enumerate(spec["subtasks"]):
                Subtask.objects.update_or_create(
                    id=demo_uuid(f"{slug}:subtask:{spec['key']}:{idx}"),
                    defaults={
                        "task": task,
                        "title": st_title,
                        "is_completed": st_done,
                        "order": idx,
                    },
                )
            for idx, (ck_text, ck_done) in enumerate(spec["checklist"]):
                TaskChecklistItem.objects.update_or_create(
                    id=demo_uuid(f"{slug}:check:{spec['key']}:{idx}"),
                    defaults={
                        "task": task,
                        "text": ck_text,
                        "is_completed": ck_done,
                        "order": idx,
                    },
                )
            created_tasks.append(task)
        return created_tasks

    def _seed_sessions(self, user, primary_sp, secondary_sp, subjects, tasks, today, tz, days, persona, prng):
        slug = persona["slug"]
        primary_tasks = [t for t in tasks if t.student_profile_id == primary_sp.id]
        total_count = 0

        for day_offset in range(days - 1, -1, -1):
            day_date = today - timedelta(days=day_offset)
            # Ensure today and yesterday have activity for high performers / improving users
            is_recent = day_offset <= 1
            if not is_recent and prng.random() > persona["active_days_prob"]:
                continue

            min_s, max_s = persona["sessions_per_day"]
            num_sessions = prng.randint(min_s, max_s)
            used_hours = []

            for s_idx in range(num_sessions):
                candidate_hours = [h for h in persona["peak_hours"] if h not in used_hours]
                hour = prng.choice(candidate_hours) if candidate_hours else prng.randint(9, 21)
                used_hours.append(hour)

                minute = prng.randint(0, 40)
                started_local = datetime.combine(day_date, dt_time(hour, minute), tzinfo=tz)
                if started_local > datetime.now(tz) - timedelta(minutes=25):
                    started_local = datetime.now(tz) - timedelta(minutes=45 + s_idx * 40)

                # Progress ratio from 0.0 (oldest) to 1.0 (today) for improving trend
                progress = (days - 1 - day_offset) / max(1, days - 1)

                min_dur, max_dur = persona["duration_range"]
                if persona["pattern"] == "improving":
                    dur_scale = 0.4 + 0.6 * progress
                    duration_sec = int(min_dur + (max_dur - min_dur) * dur_scale * prng.uniform(0.85, 1.05))
                else:
                    duration_sec = prng.randint(min_dur, max_dur)
                duration_sec = max(900, (duration_sec // 60) * 60)

                f_low, f_high = persona["focus_range"]
                if persona["pattern"] == "improving":
                    target_focus = f_low + (f_high - f_low) * progress + prng.uniform(-0.04, 0.04)
                else:
                    target_focus = prng.uniform(f_low, f_high)
                target_focus = max(0.35, min(0.96, target_focus))

                splits = _build_timeline_and_splits(
                    duration_sec,
                    target_focus,
                    persona["distraction_bias"],
                    persona["drowsy_bias"],
                    prng,
                )

                ended_local = started_local + timedelta(seconds=duration_sec)
                subj = subjects[(day_offset + s_idx) % len(subjects)]
                linked_task = primary_tasks[(day_offset + s_idx) % len(primary_tasks)] if primary_tasks else None

                has_phone = prng.random() < persona["phone_prob"]
                phone_secs = prng.randint(45, max(60, splits["distracted_seconds"] // 2 + 60)) if has_phone else 0
                web_offtask = prng.randint(30, max(45, splits["distracted_seconds"] // 2 + 45)) if has_phone else prng.randint(0, 30)

                client_id = demo_uuid(f"{slug}:session:{day_date.isoformat()}:{s_idx}")
                session, _ = StudySession.objects.update_or_create(
                    user=user,
                    client_id=client_id,
                    defaults={
                        "student_profile": primary_sp,
                        "subject": subj,
                        "task": linked_task,
                        "started_at": started_local,
                        "ended_at": ended_local,
                        "duration_seconds": duration_sec,
                        "focused_seconds": splits["focused_seconds"],
                        "reading_seconds": splits["reading_seconds"],
                        "distracted_seconds": splits["distracted_seconds"],
                        "drowsy_seconds": splits["drowsy_seconds"],
                        "away_seconds": splits["away_seconds"],
                        "focus_score": splits["focus_score"],
                        "longest_focus_streak_seconds": splits["longest_focus_streak_seconds"],
                        "blink_count": prng.randint(120, 420),
                        "yawn_count": 2 if splits["drowsy_seconds"] > 180 else prng.randint(0, 1),
                        "microsleep_count": 1 if persona["pattern"] == "easily_distracted" and prng.random() < 0.25 else 0,
                        "avg_perclos": round(prng.uniform(0.04, 0.14), 3),
                        "max_perclos": round(prng.uniform(0.14, 0.32), 3),
                        "alerts_level1": 1 if splits["distracted_seconds"] > 240 else 0,
                        "alerts_level2": 1 if splits["drowsy_seconds"] > 240 else 0,
                        "alerts_level3": 0,
                        "sensitivity": "medium",
                        "gentle_mode": persona["pattern"] == "easily_distracted",
                        "calibrated": True,
                        "device_type": "desktop",
                        "app_version": "3.0.0",
                        "pomodoro_run_id": demo_uuid(f"{slug}:pomo:{day_date.isoformat()}"),
                        "pomodoro_index": s_idx + 1,
                        "planned_seconds": 3000 if persona["pomodoro_preset"] == "50/10" else 1500,
                        "ended_early": False,
                        "breaks_taken": s_idx,
                        "phone_seconds": phone_secs,
                        "phone_count": prng.randint(1, 3) if phone_secs > 0 else 0,
                        "phone_detection_active_seconds": duration_sec,
                        "web_tracking_active_seconds": duration_sec,
                        "web_study_seconds": max(0, duration_sec - web_offtask - 120),
                        "web_offtask_seconds": web_offtask,
                        "web_tab_switches": prng.randint(8, 28) if persona["pattern"] == "easily_distracted" else prng.randint(1, 8),
                        "timeline": splits["timeline"],
                        "notes": f"[DEMO] {subj.name} study block",
                    },
                )
                total_count += 1

                # Deterministic SessionEvents (skip if already seeded for this session)
                if not session.events.exists():
                    events = [
                        SessionEvent(
                            session=session,
                            type="pomodoro_start",
                            offset_seconds=0,
                            payload={"preset": persona["pomodoro_preset"]},
                        ),
                        SessionEvent(
                            session=session,
                            type="pomodoro_complete",
                            offset_seconds=max(10, duration_sec - 5),
                            payload={"focus_score": splits["focus_score"]},
                        ),
                    ]
                    if phone_secs > 60:
                        events.append(
                            SessionEvent(
                                session=session,
                                type="phone_start",
                                offset_seconds=min(duration_sec - 120, 420),
                                payload={"source": "demo"},
                            )
                        )
                    SessionEvent.objects.bulk_create(events)

        # Add 2 isolated sessions on secondary profile if present
        if secondary_sp is not None:
            sec_tasks = [t for t in tasks if t.student_profile_id == secondary_sp.id]
            for idx in range(2):
                d = today - timedelta(days=idx + 1)
                started_local = datetime.combine(d, dt_time(17, 15), tzinfo=tz)
                duration_sec = 1800
                splits = _build_timeline_and_splits(duration_sec, 0.82, 0.08, 0.04, prng)
                StudySession.objects.update_or_create(
                    user=user,
                    client_id=demo_uuid(f"{slug}:sec_session:{idx}"),
                    defaults={
                        "student_profile": secondary_sp,
                        "subject": subjects[1],
                        "task": sec_tasks[0] if sec_tasks else None,
                        "started_at": started_local,
                        "ended_at": started_local + timedelta(seconds=duration_sec),
                        "duration_seconds": duration_sec,
                        "focused_seconds": splits["focused_seconds"],
                        "reading_seconds": splits["reading_seconds"],
                        "distracted_seconds": splits["distracted_seconds"],
                        "drowsy_seconds": splits["drowsy_seconds"],
                        "away_seconds": splits["away_seconds"],
                        "focus_score": splits["focus_score"],
                        "longest_focus_streak_seconds": splits["longest_focus_streak_seconds"],
                        "calibrated": True,
                        "timeline": splits["timeline"],
                        "notes": "[DEMO] Secondary profile session",
                    },
                )
                total_count += 1

        return total_count

    def _seed_schedule_blocks(self, user, primary_sp, tasks, subjects, today, tz, persona):
        slug = persona["slug"]
        peak_h = persona["peak_hours"][0]
        alt_h = persona["peak_hours"][-1] if len(persona["peak_hours"]) > 1 else (peak_h + 2) % 24
        if alt_h == peak_h:
            alt_h = (peak_h + 2) % 24

        block_defs = [
            ("b1", today - timedelta(days=1), peak_h, 60, "completed", "ai", subjects[0], tasks[0],
             f"Aligned with {persona['display_name']}'s peak focus window ({peak_h:02d}:00) for high-priority work."),
            ("b2", today, peak_h, 50, "planned", "ai", subjects[0], tasks[0],
             "Scheduled during top chronotype productivity slot to finish today's urgent task."),
            ("b3", today + timedelta(days=1), alt_h, 60, "planned", "ai", subjects[1], tasks[1],
             "Balanced afternoon/evening block matching medium-high cognitive demand."),
            ("b4", today + timedelta(days=2), peak_h, 45, "planned", "manual", subjects[3], tasks[3],
             "Manual catch-up slot reserved for overdue reading and flashcards."),
        ]

        for key, b_date, hour, mins, status, source, subj, task, reason in block_defs:
            start_dt = datetime.combine(b_date, dt_time(hour % 24, 0), tzinfo=tz)
            end_dt = start_dt + timedelta(minutes=mins)
            ScheduledBlock.objects.update_or_create(
                id=demo_uuid(f"{slug}:block:{key}"),
                defaults={
                    "user": user,
                    "student_profile": primary_sp,
                    "task": task,
                    "subject": subj,
                    "title": task.title if task else f"{subj.name} Study",
                    "start_at": start_dt,
                    "end_at": end_dt,
                    "timezone_name": persona["timezone"],
                    "source": source,
                    "status": status,
                    "ai_reason": reason,
                },
            )
        return len(block_defs)

    def _seed_coach(self, user, persona, today):
        consent, _ = CoachConsent.objects.get_or_create(user=user)
        consent.grant(CURRENT_CONSENT_VERSION)

        analytics_svc = AnalyticsService(user)
        overview_data = analytics_svc.get_overview(range_str="7d")
        hourly = analytics_svc.get_hourly(range_str="7d")
        subjects_data = analytics_svc.get_subjects(range_str="7d")

        delta = overview_data.get("delta") or {}
        analytics_overview = {
            "total_focused_minutes": round(overview_data.get("focused_seconds", 0) / 60),
            "weighted_focus_score": overview_data.get("weighted_focus_score", 0),
            "delta_minutes_vs_prev": round(delta.get("score_points", 0) or 0) if isinstance(delta, dict) else 0,
            "delta_score_points": delta.get("score_points", 0) if isinstance(delta, dict) else 0,
            "days_studied": overview_data.get("days_studied", 0),
            "daily_goal_minutes": getattr(user.profile, "daily_goal_minutes", 120),
            "goal_days_hit": overview_data.get("goal_hit_days", 0),
            "session_count": overview_data.get("sessions_count", 0),
            "avg_session_minutes": round(overview_data.get("avg_session_seconds", 0) / 60),
            "sweet_spot_bucket_label": "25-45m",
        }

        gamification_stats = {
            "level_title": f"Level {getattr(user.gamification, 'level', 1) if hasattr(user, 'gamification') else 1}",
            "current_streak": getattr(user.gamification, "current_streak", 0) if hasattr(user, "gamification") else 0,
        }

        ctx, mapping = build_weekly_context(
            analytics_overview,
            [],
            hourly,
            subjects_data,
            user.profile,
            gamification_stats,
        )
        year, week_num, _ = today.isocalendar()
        period_key = f"{year}-W{week_num:02d}"
        from coach.providers.mock import MockProvider
        CoachService(user, provider=MockProvider()).generate_weekly_plan(ctx, mapping, period_key)

        # Deterministic demo Ask Coach insight report
        CoachReport.objects.update_or_create(
            user=user,
            kind="ask",
            period_key=f"demo-ask-{persona['slug']}",
            defaults={
                "input_hash": f"demo-{persona['slug']}",
                "prompt_version": PROMPT_VERSION,
                "source": "fallback",
                "model_name": "demo-seed",
                "output": {
                    "answer": f"[DEMO] Based on your recent 45-day trend ({persona['description']}), "
                              f"your strongest study window starts around {persona['peak_hours'][0]:02d}:00.",
                    "tips": [
                        "Anchor your hardest task to your top peak focus hour.",
                        "Keep phone alerts silenced during the first 25 minutes.",
                    ],
                },
            },
        )
