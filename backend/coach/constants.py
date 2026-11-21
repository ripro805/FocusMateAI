"""
FocusMate AI - Coach App Constants
Non-negotiable allow-lists, quotas, safety configurations, and prompt versions.
"""

import os
import logging

logger = logging.getLogger('focusmate.coach')

# Versioning
PROMPT_VERSION = "v1.0"
CURRENT_CONSENT_VERSION = 3

# Quotas per day by plan
DEFAULT_COACH_QUOTAS = {
    'free': {
        'weekly_plan': 2,
        'debrief': 10,
        'ask': 10,
    },
    'premium': {
        'weekly_plan': 10,
        'debrief': 50,
        'ask': 50,
    },
}

# Max tokens per kind
COACH_MAX_TOKENS = {
    'weekly_plan': 800,
    'debrief': 400,
    'ask': 450,
}

# Strict input length limit for user free-text
MAX_QUESTION_LENGTH = 300

# Global budget default
DEFAULT_GLOBAL_DAILY_TOKEN_BUDGET = 200000
DEFAULT_TIMEOUT_SECONDS = 20

# ---------------------------------------------------------------------------
# Strict Allow-Lists
# ---------------------------------------------------------------------------

WEEKLY_CONTEXT_ALLOWLIST = {
    'week_total_focused_minutes',
    'weighted_focus_score',
    'delta_minutes_vs_prev',
    'delta_score_points',
    'days_studied',
    'daily_goal_minutes',
    'goal_days_hit',
    'avg_session_minutes',
    'sweet_spot_bucket_label',
    'best_hour_windows',
    'low_energy_windows',
    'per_subject',
    'state_split_percentages',
    'yawns_per_hour',
    'microsleeps_count',
    'level_title',
    'streak_length',
    'session_count',
    'language',
    'phone_share_of_distraction_percent',
    'phone_free_session_rate_percent',
    'web_offtask_share_percent',
    'web_tab_switches_per_hour_bucket',
    'web_clean_session_rate_percent',
}

DEBRIEF_CONTEXT_ALLOWLIST = {
    'duration_minutes',
    'score',
    'state_split_percentages',
    'longest_focus_run_minutes',
    'first_drift_minute',
    'alerts_counts',
    'pomodoro_completed',
    'vs_personal_average_delta',
    'subject_alias',
}

# Human-readable list of what is NEVER sent to any LLM (for consent screen and docs)
NEVER_SENT_FIELDS = [
    'video_and_camera_frames',
    'facial_landmarks_and_mesh',
    'user_email_and_real_name',
    'user_ids_and_database_keys',
    'circle_and_leaderboard_data',
    'family_and_parent_data',
    'other_users_data',
    'exact_session_timestamps',
    'device_type_and_ip_address',
    'raw_session_timelines',
    'browsing_domains_and_urls',
]

# Localized labels for allow-list and never-sent fields (used by GET /consent-info/)
ALLOWLIST_FIELD_LABELS = {
    'week_total_focused_minutes': {'bn': 'সাপ্তাহিক মোট মনোযোগের সময় (মিনিট)', 'en': 'Weekly total focused time (minutes)'},
    'weighted_focus_score': {'bn': 'গড় ফোকাস স্কোর (শতাংশ)', 'en': 'Weighted focus score (%)'},
    'delta_minutes_vs_prev': {'bn': 'আগের সপ্তাহের তুলনায় পড়ার সময়ের পরিবর্তন', 'en': 'Change in study time vs previous week'},
    'delta_score_points': {'bn': 'স্কোরের পরিবর্তন', 'en': 'Change in focus score points'},
    'days_studied': {'bn': 'সপ্তাহে অধ্যয়ন করা দিনের সংখ্যা', 'en': 'Number of study days this week'},
    'daily_goal_minutes': {'bn': 'দৈনিক পড়াশোনার লক্ষ্য', 'en': 'Daily study goal (minutes)'},
    'goal_days_hit': {'bn': 'লক্ষ্য পূরণ হওয়া দিনের সংখ্যা', 'en': 'Days daily goal was reached'},
    'avg_session_minutes': {'bn': 'গড় সেশন স্থায়িত্ব', 'en': 'Average session duration'},
    'sweet_spot_bucket_label': {'bn': 'সর্বোচ্চ মনোযোগের সেশন ব্যাপ্তি', 'en': 'Optimal session duration bracket'},
    'best_hour_windows': {'bn': 'দিনের সেরা ফোকাস ঘণ্টা (যেমন: ০৮-১০)', 'en': 'Best focus hours (e.g. 08-10)'},
    'low_energy_windows': {'bn': 'ক্লান্তির সময়সীমা', 'en': 'Low energy hour windows'},
    'per_subject': {'bn': 'বিষয়ভিত্তিক মনোযোগ (ছদ্মনাম S1, S2 সহ)', 'en': 'Subject focus summary (with aliases S1, S2)'},
    'state_split_percentages': {'bn': 'মনোযোগের অনুপাত (ফোকাস, রিডিং, ডিস্ট্র্যাকশন)', 'en': 'Attention distribution percentages'},
    'yawns_per_hour': {'bn': 'ঘণ্টাপ্রতি হাই তোলার আনুমানিক হার', 'en': 'Estimated yawns per hour'},
    'microsleeps_count': {'bn': 'মাইক্রোস্লিপ গণনার সংখ্যা', 'en': 'Microsleep events count'},
    'level_title': {'bn': 'গ্যামিফিকেশন পদবী (যেমন: Deep Thinker)', 'en': 'Gamification title (e.g. Deep Thinker)'},
    'streak_length': {'bn': 'বর্তমান স্ট্রিকের দৈর্ঘ্য', 'en': 'Current streak days'},
    'session_count': {'bn': 'মোট সেশনের সংখ্যা', 'en': 'Total session count'},
    'language': {'bn': 'পছন্দের ভাষা (বাংলা/ইংরেজি)', 'en': 'Preferred language'},
    'phone_share_of_distraction_percent': {'bn': 'ফোনের কারণে বিঘ্ন ঘটার হার (শতাংশ)', 'en': 'Phone share of distraction (%)'},
    'phone_free_session_rate_percent': {'bn': 'ফোনমুক্ত সেশনের হার (শতাংশ)', 'en': 'Phone-free session rate (%)'},
    'web_offtask_share_percent': {'bn': 'অফ-টাস্ক ওয়েবসাইটের হার (শতাংশ)', 'en': 'Off-task website share (%)'},
    'web_tab_switches_per_hour_bucket': {'bn': 'ঘণ্টাপ্রতি ট্যাব পরিবর্তনের মাত্রা (কম/মাঝারি/বেশি)', 'en': 'Tab switches per hour level (low/medium/high)'},
    'web_clean_session_rate_percent': {'bn': 'অফ-টাস্ক ওয়েবসাইট মুক্ত সেশনের হার (%)', 'en': 'Clean website session rate (%)'},
}

NEVER_SENT_LABELS = {
    'video_and_camera_frames': {'bn': 'কোনো ভিডিও, ওয়েবক্যাম ফ্রেম বা ছবি', 'en': 'Video, webcam frames or images'},
    'facial_landmarks_and_mesh': {'bn': 'মুখমণ্ডলের ল্যান্ডমার্ক বা ফেস মেশ ডেটা', 'en': 'Facial landmarks or face mesh data'},
    'user_email_and_real_name': {'bn': 'ইমেইল, নাম বা ডাকনাম', 'en': 'Email address, real name or nickname'},
    'user_ids_and_database_keys': {'bn': 'ইউজার আইডি বা ডাটাবেজ প্রাইমারি কি', 'en': 'User ID or database primary keys'},
    'circle_and_leaderboard_data': {'bn': 'সার্কেল, বন্ধু বা লিডারবোর্ড সম্পর্কিত তথ্য', 'en': 'Circle, friends or leaderboard data'},
    'family_and_parent_data': {'bn': 'ফ্যামিলি বা প্যারেন্ট মোডের তথ্য', 'en': 'Family or parent mode data'},
    'other_users_data': {'bn': 'অন্য কোনো শিক্ষার্থীর পড়াশোনার ডেটা', 'en': 'Other students’ study data'},
    'exact_session_timestamps': {'bn': 'সেশনের নিখুঁত টাইমস্ট্যাম্প বা তারিখ', 'en': 'Exact session timestamps or start dates'},
    'device_type_and_ip_address': {'bn': 'ডিভাইস বা আইপি অ্যাড্রেস', 'en': 'Device details or IP address'},
    'raw_session_timelines': {'bn': 'রেন্ডম টাইমলাইন স্ট্রিং (FRDZA)', 'en': 'Raw timeline strings (FRDZA)'},
    'browsing_domains_and_urls': {'bn': 'কোনো ওয়েবসাইটের নাম বা ইউআরএল', 'en': 'Browsed domain names or URLs'},
}

# ---------------------------------------------------------------------------
# Crisis Support Contacts
# ---------------------------------------------------------------------------
# IMPORTANT: The owner must configure real, verified local crisis support numbers.
# If empty or placeholder, a startup warning is logged.
SUPPORT_CONTACT_CONFIG = {
    'phone_bd': os.environ.get('COACH_SUPPORT_PHONE_BD', 'Kaan Pete Roi: +8801779554391'),
    'phone_global': os.environ.get('COACH_SUPPORT_PHONE_GLOBAL', 'International: https://findahelpline.com'),
    'text': os.environ.get('COACH_SUPPORT_TEXT', 'Text HOME to 741741 (where available)'),
    'website': 'https://findahelpline.com',
}

if 'PLACEHOLDER' in SUPPORT_CONTACT_CONFIG.get('phone_bd', '') or not SUPPORT_CONTACT_CONFIG.get('phone_bd'):
    logger.warning(
        "[Coach Safety] SUPPORT_CONTACT_CONFIG contains placeholder or empty numbers! "
        "Please set COACH_SUPPORT_PHONE_BD in backend/.env for real student crisis support."
    )
