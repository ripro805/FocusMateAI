"""
FocusMate AI - Extended Demo Seed Command (Modules 4 & 5)
Generates 45 days of realistic study sessions for demo@focusmate.local with planted patterns:
- Strong focus between 8:00 AM - 11:00 AM
- Drowsy / low-energy window after 3:00 PM (15:00 - 18:00)
- Higher Mathematics as weakest subject vs Physics/Programming
- 25-45 minute sessions as the sweet spot
- Pomodoro runs linked with pomodoro_run_id and events
- 12-day active streak with 1 freeze consumed
- 6-8 earned badges and mixed quest completion
- Automatic gamification recompute at the end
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
from gamification.models import XPLedger, UserBadge, GamificationStats
from gamification.services import GamificationService
from billing.models import Plan, EntitlementGrant

User = get_user_model()


class Command(BaseCommand):
    help = "Seeds 45 days of realistic study sessions with planted patterns and gamification state for demo user."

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
            "pomodoroPreset": "classic",
            "pomodoroAutoStartBreaks": True,
            "pomodoroAutoStartFocus": False,
            "pomodoroBreakChime": True,
            "keepScreenAwake": True,
            "eyeExerciseTips": True,
            "questsEnabled": True,
            "showStreakOnHeader": True,
            "shareCardIncludeName": False,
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

        # Seed Module 11 default study pass plans
        Plan.objects.get_or_create(
            code='monthly_pass',
            defaults={
                'name_bn': 'মাসিক স্টাডি পাস',
                'name_en': 'Monthly Study Pass',
                'description_bn': '৩০ দিনের জন্য আনলিমিটেড অ্যানালিটিক্স ও এআই কোচ',
                'description_en': '30-day unlimited study analytics & AI study debriefs',
                'period_days': 30,
                'price_minor': 29900,
                'currency': 'BDT',
                'active': True,
                'sort_order': 1,
            }
        )
        Plan.objects.get_or_create(
            code='quarterly_pass',
            defaults={
                'name_bn': 'ত্রৈমাসিক স্টাডি পাস',
                'name_en': 'Quarterly Study Pass',
                'description_bn': '৯০ দিনের জন্য ফুল অ্যাক্সেস ও বিশেষ থিম',
                'description_en': '90-day full access with cosmetic study themes',
                'period_days': 90,
                'price_minor': 79900,
                'currency': 'BDT',
                'active': True,
                'sort_order': 2,
            }
        )
        Plan.objects.get_or_create(
            code='annual_pass',
            defaults={
                'name_bn': 'বার্ষিক স্টাডি পাস',
                'name_en': 'Annual Study Pass',
                'description_bn': '৩৬৫ দিনের জন্য সর্বোচ্চ সঞ্চয় ও সকল প্রিমিয়াম ফিচার',
                'description_en': '365-day best value study pass with all premium tools',
                'period_days': 365,
                'price_minor': 249900,
                'currency': 'BDT',
                'active': True,
                'sort_order': 3,
            }
        )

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

        # Clear existing sessions & gamification for clean seed
        XPLedger.objects.filter(user=user).delete()
        UserBadge.objects.filter(user=user).delete()
        GamificationStats.objects.filter(user=user).delete()
        StudySession.objects.filter(user=user).delete()

        # 3. Generate 45 Days of Data
        now_local = datetime.now(tz)
        today = now_local.date()

        sessions_to_create = []
        events_to_create = []
        total_sessions_created = 0

        # We construct a 12-day streak ending today:
        # Days: today - 12 days to today:
        # Let day offset 0 be today, 1 be yesterday, ..., 12 be 12 days ago.
        # Day 6 (6 days ago): missed day (e.g. 0 min), but freeze earned at Day 7 protects it!
        # Days 13 to 44: mixed past history with occasional gaps.
        qualifying_offsets = set(range(13)) - {6}  # 0 to 12 except 6 (day 6 missed and frozen)

        # Pre-seed random generator for reproducible demo data
        prng = random.Random(42)

        for day_offset in range(44, -1, -1):
            session_date = today - timedelta(days=day_offset)

            # Determine whether this day has study sessions
            if day_offset <= 12:
                has_sessions = (day_offset in qualifying_offsets)
            else:
                # Historical days: 70% chance of studying
                has_sessions = prng.random() < 0.70

            if not has_sessions:
                continue

            # Number of sessions for the day
            if day_offset in [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12]:
                num_sessions = prng.choice([1, 2, 3])
            else:
                num_sessions = prng.choice([1, 2])

            # Is this day a Pomodoro day?
            is_pomodoro_day = (day_offset % 3 == 0)
            pomodoro_run_id = uuid.uuid4() if is_pomodoro_day else None

            current_time_cursor = time(8, 30)

            for s_idx in range(num_sessions):
                subj_name, _ = prng.choice(subjects_data)
                subject = subject_map[subj_name]

                # Determine slot & duration
                if is_pomodoro_day:
                    dur_minutes = 25
                    slot_type = "morning_peak" if current_time_cursor.hour < 12 else "afternoon_dip"
                    planned_sec = 1500
                    ended_early = False
                    p_index = s_idx + 1
                    breaks_taken = s_idx
                else:
                    dur_minutes = prng.choice([25, 30, 45, 60])
                    slot_type = "morning_peak" if current_time_cursor.hour < 12 else "afternoon_dip"
                    planned_sec = None
                    ended_early = False
                    p_index = None
                    breaks_taken = 0

                duration_sec = dur_minutes * 60

                # Focus distribution based on planted pattern
                if subj_name == "Higher Mathematics":
                    target_score = prng.uniform(55, 65)
                elif slot_type == "morning_peak":
                    target_score = prng.uniform(84, 94)
                elif slot_type == "afternoon_dip":
                    target_score = prng.uniform(60, 72)
                else:
                    target_score = prng.uniform(75, 85)

                focused_total = int(duration_sec * (target_score / 100.0))
                reading_sec = int(focused_total * prng.uniform(0.15, 0.35))
                focused_sec = focused_total - reading_sec
                remaining = duration_sec - focused_total

                if slot_type == "afternoon_dip":
                    drowsy_sec = int(remaining * prng.uniform(0.6, 0.85))
                    distracted_sec = remaining - drowsy_sec
                    yawns = prng.randint(2, 5)
                    microsleeps = prng.randint(1, 3)
                    l1, l2, l3 = prng.randint(1, 3), prng.randint(1, 2), 1
                else:
                    drowsy_sec = int(remaining * prng.uniform(0.0, 0.2))
                    distracted_sec = remaining - drowsy_sec
                    yawns = prng.randint(0, 1)
                    microsleeps = 0
                    l1, l2, l3 = (1, 0, 0) if prng.random() < 0.3 else (0, 0, 0)

                # Generate bucket timeline
                num_buckets = math.ceil(duration_sec / 10.0)
                f_buckets = int(focused_sec / 10.0)
                r_buckets = int(reading_sec / 10.0)
                d_buckets = int(distracted_sec / 10.0)
                z_buckets = num_buckets - (f_buckets + r_buckets + d_buckets)

                bucket_list = ['F'] * f_buckets + ['R'] * r_buckets + ['D'] * d_buckets + ['Z'] * max(0, z_buckets)
                prng.shuffle(bucket_list)
                timeline = "".join(bucket_list[:num_buckets])

                start_dt = datetime.combine(session_date, current_time_cursor, tzinfo=tz)
                end_dt = start_dt + timedelta(seconds=duration_sec)

                # Advance cursor for next session
                next_start_hour = min(21, current_time_cursor.hour + (dur_minutes // 60) + prng.choice([1, 2, 3]))
                current_time_cursor = time(next_start_hour, prng.choice([0, 15, 30]))

                computed_score = round(((focused_sec + reading_sec) / duration_sec) * 100.0, 1)

                phone_sec = None
                phone_cnt = None
                phone_act = None
                phone_frames = None
                phone_idle = None
                phone_allowed = None
                phone_ver = None

                # Seed phone detection on ~60% of sessions
                if prng.random() < 0.6:
                    phone_act = duration_sec
                    phone_frames = int(duration_sec * 2.5)
                    phone_ver = 'efficientdet-lite0-v1'
                    start_h = start_dt.hour
                    if subj_name == "Physics Mechanics":
                        phone_sec = 0
                        phone_cnt = 0
                    elif 15 <= start_h <= 17:
                        phone_sec = min(distracted_sec, int(distracted_sec * 0.6) + 30)
                        phone_cnt = max(1, phone_sec // 45)
                    elif prng.random() < 0.4:
                        phone_sec = 0
                        phone_cnt = 0
                    else:
                        phone_sec = min(distracted_sec, prng.randint(10, max(15, distracted_sec)))
                        phone_cnt = max(1, phone_sec // 60)
                    phone_idle = prng.randint(0, 120)

                # Seed web extension tracking on ~50% of sessions
                web_active = None
                web_study = None
                web_mixed = None
                web_offtask = None
                web_neutral = None
                web_outside = None
                web_hidden = None
                web_allowed = None
                web_switches = None
                web_episodes = None
                web_nudges_sh = None
                web_nudges_dis = None
                web_counted_dist = None
                ext_ver = None

                if prng.random() < 0.5:
                    ext_ver = "1.0.0"
                    web_active = duration_sec
                    if prng.random() < 0.35:
                        web_offtask = 0
                        web_study = int(duration_sec * prng.uniform(0.7, 0.9))
                        web_mixed = int(duration_sec * 0.05)
                        web_neutral = int(duration_sec * 0.05)
                        web_outside = max(0, duration_sec - (web_study + web_mixed + web_neutral))
                        web_hidden = 0
                        web_allowed = 0
                        web_switches = prng.randint(4, 15)
                        web_episodes = 0
                        web_nudges_sh = 0
                        web_nudges_dis = 0
                        web_counted_dist = False
                    else:
                        web_offtask = min(distracted_sec, prng.randint(30, max(45, distracted_sec)))
                        web_study = int(duration_sec * 0.5)
                        web_mixed = int(duration_sec * 0.1)
                        web_neutral = int(duration_sec * 0.05)
                        web_outside = max(0, duration_sec - (web_study + web_mixed + web_offtask + web_neutral))
                        web_hidden = int(web_offtask * prng.uniform(0.2, 0.5))
                        web_allowed = prng.randint(0, 60)
                        web_switches = prng.randint(15, 45)
                        web_episodes = max(1, web_offtask // 60)
                        web_nudges_sh = prng.randint(1, 3)
                        web_nudges_dis = prng.randint(0, web_nudges_sh)
                        web_counted_dist = True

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
                    longest_focus_streak_seconds=int(focused_sec * 0.6),
                    blink_count=prng.randint(15, 25) * (dur_minutes),
                    yawn_count=yawns,
                    microsleep_count=microsleeps,
                    avg_perclos=round(drowsy_sec / duration_sec * 0.4, 4),
                    max_perclos=round(min(1.0, (drowsy_sec / duration_sec * 0.6) + 0.1), 4),
                    alerts_level1=l1,
                    alerts_level2=l2,
                    alerts_level3=l3,
                    phone_seconds=phone_sec,
                    phone_count=phone_cnt,
                    phone_detection_active_seconds=phone_act,
                    phone_frames_checked=phone_frames,
                    phone_visible_idle_seconds=phone_idle,
                    phone_allowed_seconds=phone_allowed,
                    phone_model_version=phone_ver,
                    web_tracking_active_seconds=web_active,
                    web_study_seconds=web_study,
                    web_mixed_seconds=web_mixed,
                    web_offtask_seconds=web_offtask,
                    web_neutral_seconds=web_neutral,
                    web_outside_seconds=web_outside,
                    web_hidden_distraction_seconds=web_hidden,
                    web_allowed_seconds=web_allowed,
                    web_tab_switches=web_switches,
                    web_offtask_episodes=web_episodes,
                    web_nudges_shown=web_nudges_sh,
                    web_nudges_dismissed=web_nudges_dis,
                    web_counted_as_distracted=web_counted_dist,
                    extension_version=ext_ver,
                    sensitivity="medium",
                    gentle_mode=False,
                    calibrated=True,
                    device_type="desktop",
                    app_version="1.5.0",
                    pomodoro_run_id=pomodoro_run_id,
                    pomodoro_index=p_index,
                    planned_seconds=planned_sec,
                    ended_early=ended_early,
                    breaks_taken=breaks_taken,
                    timeline=timeline,
                    notes=f"{subj_name} deep work session ({slot_type})",
                )
                sessions_to_create.append(session)
                total_sessions_created += 1

                # Events
                if is_pomodoro_day:
                    events_to_create.append(SessionEvent(
                        session=session,
                        type="pomodoro_start",
                        offset_seconds=0,
                        payload={"planned_seconds": planned_sec}
                    ))
                    events_to_create.append(SessionEvent(
                        session=session,
                        type="pomodoro_complete",
                        offset_seconds=duration_sec,
                        payload={"pomodoro_index": p_index}
                    ))
                    if breaks_taken > 0:
                        events_to_create.append(SessionEvent(
                            session=session,
                            type="break_end",
                            offset_seconds=0,
                            payload={"break_duration": 300}
                        ))

                if phone_sec and phone_sec > 0:
                    start_off = int(duration_sec * 0.4)
                    end_off = min(duration_sec - 10, start_off + phone_sec)
                    events_to_create.append(SessionEvent(
                        session=session,
                        type="phone_start",
                        offset_seconds=start_off,
                        payload={"confidence": 0.82}
                    ))
                    events_to_create.append(SessionEvent(
                        session=session,
                        type="phone_end",
                        offset_seconds=end_off,
                        payload={"duration_seconds": phone_sec}
                    ))

                if web_offtask and web_offtask > 0:
                    start_off = int(duration_sec * 0.5)
                    end_off = min(duration_sec - 10, start_off + web_offtask)
                    events_to_create.append(SessionEvent(
                        session=session,
                        type="web_offtask_start",
                        offset_seconds=start_off,
                        payload={"category": "offtask"}
                    ))
                    events_to_create.append(SessionEvent(
                        session=session,
                        type="web_offtask_end",
                        offset_seconds=end_off,
                        payload={"duration_seconds": web_offtask}
                    ))

                if yawns > 0:
                    for _ in range(yawns):
                        events_to_create.append(SessionEvent(
                            session=session,
                            type="yawn",
                            offset_seconds=prng.randint(300, max(301, duration_sec - 100)),
                            payload={"mar": round(prng.uniform(0.65, 0.85), 2)}
                        ))
                if microsleeps > 0:
                    for _ in range(microsleeps):
                        events_to_create.append(SessionEvent(
                            session=session,
                            type="microsleep",
                            offset_seconds=prng.randint(1200, max(1201, duration_sec - 50)),
                            payload={"ear": round(prng.uniform(0.08, 0.14), 2)}
                        ))
                if l3 > 0:
                    events_to_create.append(SessionEvent(
                        session=session,
                        type="alert_l3",
                        offset_seconds=min(duration_sec - 60, prng.randint(1200, 2000)),
                        payload={"reason": "persistent_drowsy"}
                    ))

        # Bulk save sessions and events
        StudySession.objects.bulk_create(sessions_to_create)
        SessionEvent.objects.bulk_create(events_to_create)

        # 4. Run Gamification Recompute
        gamification_service = GamificationService(user)
        state = gamification_service.recompute_user()

        earned_badges = [b['code'] for b in state['badges'] if b['earned']]

        # 5. Module 7 Coach Setup & Seed Reports
        from coach.models import CoachConsent, CoachReport
        from coach.constants import CURRENT_CONSENT_VERSION, PROMPT_VERSION
        from coach.services import CoachService
        from coach.context import build_weekly_context
        from analytics.services import AnalyticsService

        consent, _ = CoachConsent.objects.get_or_create(user=user)
        consent.grant(CURRENT_CONSENT_VERSION)

        user.profile.coach_language = "bn"
        user.profile.plan = "free"
        user.profile.save()

        # Generate sample weekly plan for demo
        analytics_svc = AnalyticsService(user)
        overview_data = analytics_svc.get_overview(range_str='7d')
        hourly = analytics_svc.get_hourly(range_str='7d')
        subjects_data = analytics_svc.get_subjects(range_str='7d')

        delta = overview_data.get('delta') or {}
        analytics_overview = {
            'total_focused_minutes': round(overview_data.get('focused_seconds', 0) / 60),
            'weighted_focus_score': overview_data.get('weighted_focus_score', 0),
            'delta_minutes_vs_prev': round(delta.get('score_points', 0) or 0) if isinstance(delta, dict) else 0,
            'delta_score_points': delta.get('score_points', 0) if isinstance(delta, dict) else 0,
            'days_studied': overview_data.get('days_studied', 0),
            'daily_goal_minutes': getattr(user.profile, 'daily_goal_minutes', 120),
            'goal_days_hit': overview_data.get('goal_hit_days', 0),
            'session_count': overview_data.get('sessions_count', 0),
            'avg_session_minutes': round(overview_data.get('avg_session_seconds', 0) / 60),
            'sweet_spot_bucket_label': '25-45m',
        }

        ctx, mapping = build_weekly_context(analytics_overview, [], hourly, subjects_data, user.profile, {
            'level_title': f"Level {state['level_info']['level']}",
            'current_streak': state['streak_info']['current_streak'],
        })
        coach_svc = CoachService(user)
        today = datetime.now(tz).date()
        year, week_num, _ = today.isocalendar()
        coach_svc.generate_weekly_plan(ctx, mapping, f"{year}-W{week_num:02d}")

        self.stdout.write(self.style.SUCCESS(
            f"Successfully seeded {total_sessions_created} sessions across 45 days for {demo_email}.\n"
            f"Gamification Recomputed: Level {state['level_info']['level']} ({state['total_xp']} XP), "
            f"Current Streak: {state['streak_info']['current_streak']}d, Longest: {state['streak_info']['longest_streak']}d, "
            f"Freezes Left: {state['streak_info']['freezes_available']}, Badges Earned: {len(earned_badges)} {earned_badges}\n"
            f"Coach Consent Granted (v{CURRENT_CONSENT_VERSION}) and Weekly Plan Generated."
        ))
