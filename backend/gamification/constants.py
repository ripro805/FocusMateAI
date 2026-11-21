"""
FocusMate AI - Gamification Constants
Rule-based numeric thresholds, bonuses, level parameters, and badge definitions.
Must be kept 100% in sync with frontend/src/lib/gamification/constants.js.
"""

# Session XP parameters
MIN_SESSION_DURATION_FOR_XP = 300  # 5 minutes in seconds
MIN_QUALITY_SCORE_FOR_XP = 20.0
MAX_BASE_FOCUSED_MINUTES = 150.0  # 2.5 hours cap for base calculation
BASE_XP_PER_FOCUSED_MINUTE = 2

# Quality score multiplier boundaries: (min_score, multiplier)
QUALITY_MULTIPLIERS = [
    (90.0, 1.4),
    (75.0, 1.25),
    (60.0, 1.0),
    (40.0, 0.8),
    (20.0, 0.5),
]

# Daily caps & limits
DAILY_SESSION_XP_CAP = 1000  # Max session base XP per local calendar day
OVERLAP_DISQUALIFY_THRESHOLD = 0.5  # If overlap > 50% of duration, 0 XP

# Bonus awards
BONUS_POMODORO_BLOCK = 15
BONUS_DAILY_GOAL = 60
BONUS_QUEST = 40
BONUS_STREAK_DAY_MULTIPLIER = 5
MAX_STREAK_DAY_BONUS_DAYS = 14  # Max 5 * 14 = 70 XP

# Badge tiers XP
TIER_XP = {
    'BRONZE': 30,
    'SILVER': 60,
    'GOLD': 120,
}

# Levels parameters
MAX_LEVEL = 100
LEVEL_EXPONENT = 1.6
LEVEL_BASE_MULTIPLIER = 120

# Streak parameters
STREAK_QUALIFYING_SECONDS = 900  # 15 minutes of focused_time
STREAK_FREEZE_CADENCE = 7  # 1 freeze earned every 7 consecutive days
MAX_HELD_FREEZES = 2
STREAK_AT_RISK_HOUR = 18  # 6:00 PM local time

# Daily Quests
QUEST_TYPES = [
    'FOCUS_MINUTES',
    'POMODORO_COUNT',
    'HIGH_QUALITY_SESSION',
    'LONG_SESSION',
    'TAKE_A_BREAK',
    'CALIBRATED_SESSION',
    'PHONE_FREE_SESSION',
    'CLEAN_BROWSER_SESSION',
]

# Complete Badge Catalog (Stable evaluation order; NO late-night badges!)
BADGE_DEFINITIONS = [
    {
        'code': 'FIRST_LIGHT',
        'tier': 'BRONZE',
        'hidden': False,
        'name_en': 'First Light',
        'name_bn': 'প্রথম আলো',
    },
    {
        'code': 'FIRST_DEEP_DIVE',
        'tier': 'BRONZE',
        'hidden': False,
        'name_en': 'First Deep Dive',
        'name_bn': 'গভীর নিমজ্জন',
    },
    {
        'code': 'STEADY_MIND',
        'tier': 'BRONZE',
        'hidden': False,
        'name_en': 'Steady Mind',
        'name_bn': 'স্থির চিত্ত',
    },
    {
        'code': 'DEEP_FOCUS',
        'tier': 'SILVER',
        'hidden': False,
        'name_en': 'Deep Focus',
        'name_bn': 'গভীর মনোযোগ',
    },
    {
        'code': 'IRON_EYES',
        'tier': 'SILVER',
        'hidden': False,
        'name_en': 'Iron Eyes',
        'name_bn': 'লৌহচক্ষু',
    },
    {
        'code': 'POMODORO_STARTER',
        'tier': 'BRONZE',
        'hidden': False,
        'name_en': 'Pomodoro Starter',
        'name_bn': 'পোমোডোরো শুরু',
    },
    {
        'code': 'POMODORO_PRO',
        'tier': 'SILVER',
        'hidden': False,
        'name_en': 'Pomodoro Pro',
        'name_bn': 'পোমোডোরো প্রো',
    },
    {
        'code': 'RESTED_MIND',
        'tier': 'BRONZE',
        'hidden': False,
        'name_en': 'Rested Mind',
        'name_bn': 'প্রশান্ত মন',
    },
    {
        'code': 'STREAK_3',
        'tier': 'BRONZE',
        'hidden': False,
        'name_en': '3-Day Streak',
        'name_bn': '৩ দিনের স্ট্রিক',
    },
    {
        'code': 'STREAK_7',
        'tier': 'BRONZE',
        'hidden': False,
        'name_en': '7-Day Streak',
        'name_bn': '৭ দিনের স্ট্রিক',
    },
    {
        'code': 'STREAK_14',
        'tier': 'SILVER',
        'hidden': False,
        'name_en': '14-Day Streak',
        'name_bn': '১৪ দিনের স্ট্রিক',
    },
    {
        'code': 'STREAK_30',
        'tier': 'SILVER',
        'hidden': False,
        'name_en': '30-Day Streak',
        'name_bn': '৩০ দিনের স্ট্রিক',
    },
    {
        'code': 'STREAK_60',
        'tier': 'GOLD',
        'hidden': False,
        'name_en': '60-Day Streak',
        'name_bn': '৬০ দিনের স্ট্রিক',
    },
    {
        'code': 'STREAK_100',
        'tier': 'GOLD',
        'hidden': False,
        'name_en': '100-Day Streak',
        'name_bn': '১০০ দিনের স্ট্রিক',
    },
    {
        'code': 'GOAL_GETTER',
        'tier': 'SILVER',
        'hidden': False,
        'name_en': 'Goal Getter',
        'name_bn': 'লক্ষ্য বিজয়ী',
    },
    {
        'code': 'HOURS_CLUB_10',
        'tier': 'BRONZE',
        'hidden': False,
        'name_en': '10 Hours Club',
        'name_bn': '১০ ঘণ্টার ক্লাব',
    },
    {
        'code': 'HOURS_CLUB_50',
        'tier': 'SILVER',
        'hidden': False,
        'name_en': '50 Hours Club',
        'name_bn': '৫০ ঘণ্টার ক্লাব',
    },
    {
        'code': 'HOURS_CLUB_100',
        'tier': 'GOLD',
        'hidden': False,
        'name_en': '100 Hours Club',
        'name_bn': '১০০ ঘণ্টার ক্লাব',
    },
    {
        'code': 'HOURS_CLUB_250',
        'tier': 'GOLD',
        'hidden': False,
        'name_en': '250 Hours Club',
        'name_bn': '২৫০ ঘণ্টার ক্লাব',
    },
    {
        'code': 'SUBJECT_EXPLORER',
        'tier': 'BRONZE',
        'hidden': False,
        'name_en': 'Subject Explorer',
        'name_bn': 'বহুবিদ্যা অন্বেষক',
    },
    {
        'code': 'SUBJECT_MASTER',
        'tier': 'GOLD',
        'hidden': False,
        'name_en': 'Subject Master',
        'name_bn': 'বিষয় বিশেষজ্ঞ',
    },
    {
        'code': 'EARLY_BIRD',
        'tier': 'BRONZE',
        'hidden': False,
        'name_en': 'Early Bird',
        'name_bn': 'ভোরের পাখি',
    },
    {
        'code': 'COMEBACK',
        'tier': 'SILVER',
        'hidden': True,
        'name_en': 'Comeback',
        'name_bn': 'প্রত্যাবর্তন',
    },
    {
        'code': 'CALIBRATED',
        'tier': 'BRONZE',
        'hidden': False,
        'name_en': 'Calibrated Mind',
        'name_bn': 'ক্যালিব্রেটেড মন',
    },
    {
        'code': 'PERFECT_DAY',
        'tier': 'GOLD',
        'hidden': False,
        'name_en': 'Perfect Day',
        'name_bn': 'নিখুঁত দিন',
    },
    {
        'code': 'PHONE_FREE_FOCUS',
        'tier': 'BRONZE',
        'hidden': False,
        'name_en': 'Phone-Free Focus',
        'name_bn': 'ফোনমুক্ত মনোযোগ',
    },
    {
        'code': 'POCKET_PRO',
        'tier': 'SILVER',
        'hidden': False,
        'name_en': 'Pocket Pro',
        'name_bn': 'পকেট প্রো',
    },
    {
        'code': 'CLEAN_BROWSER',
        'tier': 'BRONZE',
        'hidden': False,
        'name_en': 'Clean Browser',
        'name_bn': 'ক্লিন ব্রাউজার',
    },
    {
        'code': 'TAB_TAMER',
        'tier': 'SILVER',
        'hidden': False,
        'name_en': 'Tab Tamer',
        'name_bn': 'ট্যাব টেমার',
    },
]

BADGE_MAP = {b['code']: b for b in BADGE_DEFINITIONS}
