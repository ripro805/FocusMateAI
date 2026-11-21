/**
 * FocusMate AI - Gamification Constants (Frontend)
 * Exact mirror of backend/gamification/constants.py.
 */

export const MIN_SESSION_DURATION_FOR_XP = 300; // 5 minutes in seconds
export const MIN_QUALITY_SCORE_FOR_XP = 20.0;
export const MAX_BASE_FOCUSED_MINUTES = 150.0;
export const BASE_XP_PER_FOCUSED_MINUTE = 2;

export const QUALITY_MULTIPLIERS = [
  [90.0, 1.4],
  [75.0, 1.25],
  [60.0, 1.0],
  [40.0, 0.8],
  [20.0, 0.5],
];

export const DAILY_SESSION_XP_CAP = 1000;
export const OVERLAP_DISQUALIFY_THRESHOLD = 0.5;

export const BONUS_POMODORO_BLOCK = 15;
export const BONUS_DAILY_GOAL = 60;
export const BONUS_QUEST = 40;
export const BONUS_STREAK_DAY_MULTIPLIER = 5;
export const MAX_STREAK_DAY_BONUS_DAYS = 14;

export const TIER_XP = {
  BRONZE: 30,
  SILVER: 60,
  GOLD: 120,
};

export const MAX_LEVEL = 100;
export const LEVEL_EXPONENT = 1.6;
export const LEVEL_BASE_MULTIPLIER = 120;

export const STREAK_QUALIFYING_SECONDS = 900; // 15 minutes of focused time
export const STREAK_FREEZE_CADENCE = 7;
export const MAX_HELD_FREEZES = 2;
export const STREAK_AT_RISK_HOUR = 18; // 6:00 PM local

export const QUEST_TYPES = [
  'FOCUS_MINUTES',
  'POMODORO_COUNT',
  'HIGH_QUALITY_SESSION',
  'LONG_SESSION',
  'TAKE_A_BREAK',
  'CALIBRATED_SESSION',
  'PHONE_FREE_SESSION',
];

export const BADGE_DEFINITIONS = [
  { code: 'FIRST_LIGHT', tier: 'BRONZE', hidden: false },
  { code: 'FIRST_DEEP_DIVE', tier: 'BRONZE', hidden: false },
  { code: 'STEADY_MIND', tier: 'BRONZE', hidden: false },
  { code: 'DEEP_FOCUS', tier: 'SILVER', hidden: false },
  { code: 'IRON_EYES', tier: 'SILVER', hidden: false },
  { code: 'POMODORO_STARTER', tier: 'BRONZE', hidden: false },
  { code: 'POMODORO_PRO', tier: 'SILVER', hidden: false },
  { code: 'RESTED_MIND', tier: 'BRONZE', hidden: false },
  { code: 'STREAK_3', tier: 'BRONZE', hidden: false },
  { code: 'STREAK_7', tier: 'BRONZE', hidden: false },
  { code: 'STREAK_14', tier: 'SILVER', hidden: false },
  { code: 'STREAK_30', tier: 'SILVER', hidden: false },
  { code: 'STREAK_60', tier: 'GOLD', hidden: false },
  { code: 'STREAK_100', tier: 'GOLD', hidden: false },
  { code: 'GOAL_GETTER', tier: 'SILVER', hidden: false },
  { code: 'HOURS_CLUB_10', tier: 'BRONZE', hidden: false },
  { code: 'HOURS_CLUB_50', tier: 'SILVER', hidden: false },
  { code: 'HOURS_CLUB_100', tier: 'GOLD', hidden: false },
  { code: 'HOURS_CLUB_250', tier: 'GOLD', hidden: false },
  { code: 'SUBJECT_EXPLORER', tier: 'BRONZE', hidden: false },
  { code: 'SUBJECT_MASTER', tier: 'GOLD', hidden: false },
  { code: 'EARLY_BIRD', tier: 'BRONZE', hidden: false },
  { code: 'COMEBACK', tier: 'SILVER', hidden: true },
  { code: 'CALIBRATED', tier: 'BRONZE', hidden: false },
  { code: 'PERFECT_DAY', tier: 'GOLD', hidden: false },
  { code: 'PHONE_FREE_FOCUS', tier: 'BRONZE', hidden: false, name_en: 'Phone-Free Focus', name_bn: 'ফোনমুক্ত মনোযোগ' },
  { code: 'POCKET_PRO', tier: 'SILVER', hidden: false, name_en: 'Pocket Pro', name_bn: 'পকেট প্রো' },
];

export const BADGE_MAP = Object.fromEntries(BADGE_DEFINITIONS.map((b) => [b.code, b]));
