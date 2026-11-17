/**
 * FocusMate AI - Pure Gamification Suite (Frontend)
 * Pure, side-effect-free functions computing XP, levels, streaks, freezes, quests, and badges.
 * Guarantees 100% exact parity with backend/gamification/engine.py.
 */

import {
  DAILY_SESSION_XP_CAP,
  BONUS_POMODORO_BLOCK,
  BONUS_DAILY_GOAL,
  BONUS_QUEST,
  BONUS_STREAK_DAY_MULTIPLIER,
  MAX_STREAK_DAY_BONUS_DAYS,
  STREAK_QUALIFYING_SECONDS,
  STREAK_FREEZE_CADENCE,
  MAX_HELD_FREEZES,
} from './constants.js';

import { calculateSessionBaseXP, checkOverlap } from './xp.js';
import { calculateLevel, xpForLevel } from './levels.js';
import { simulateStreak } from './streak.js';
import { generateDailyQuests, evaluateDailyQuests } from './quests.js';
import { evaluateBadges } from './badges.js';
import { getLocalDate, getDefaultTimezone } from '../analytics/tz.js';

export {
  calculateSessionBaseXP,
  checkOverlap,
  calculateLevel,
  xpForLevel,
  simulateStreak,
  generateDailyQuests,
  evaluateDailyQuests,
  evaluateBadges,
};

export function computeGamificationState(
  sessions = [],
  events = [],
  profile = {},
  todayDateStr = '',
  currentTime = null
) {
  const tz = profile?.timezone || getDefaultTimezone();
  const userId = profile?.user_id || profile?.id || 1;
  const dailyGoalMins = profile?.daily_goal_minutes || 120;

  const todayStr = todayDateStr || getLocalDate(new Date().toISOString(), tz);
  const currentHour = currentTime ? currentTime.getHours() : new Date().getHours();

  // Sort sessions by ended_at ascending (then started_at)
  const sortedSessions = [...sessions].sort((a, b) => {
    const aEnd = new Date(a.ended_at).getTime();
    const bEnd = new Date(b.ended_at).getTime();
    if (aEnd !== bEnd) return aEnd - bEnd;
    return new Date(a.started_at).getTime() - new Date(b.started_at).getTime();
  });

  const ledgerRows = [];
  const dailySessionXpAcc = {};
  const dayFocusedSecAcc = {};
  const dayStudySecAcc = {};
  const daySessionsMap = {};

  const processedPriorSessions = [];

  // 1. Process Sessions for base XP & Pomodoro block bonuses
  for (const s of sortedSessions) {
    const sId = String(s.id || s.client_id);
    const localDStr = getLocalDate(s.ended_at, tz);

    const focSec = (s.focused_seconds || 0) + (s.reading_seconds || 0);
    const durSec = s.duration_seconds || 0;
    dayFocusedSecAcc[localDStr] = (dayFocusedSecAcc[localDStr] || 0) + focSec;
    dayStudySecAcc[localDStr] = (dayStudySecAcc[localDStr] || 0) + durSec;

    if (!daySessionsMap[localDStr]) daySessionsMap[localDStr] = [];
    daySessionsMap[localDStr].push(s);

    const isOverlapping = checkOverlap(s, processedPriorSessions);
    processedPriorSessions.push(s);

    const { rawXp, qualityScore, isEligible } = calculateSessionBaseXP(s);

    let awardedXp = 0;
    let capped = false;

    if (isOverlapping || !isEligible) {
      awardedXp = 0;
      capped = false;
    } else {
      const currentDayXp = dailySessionXpAcc[localDStr] || 0;
      const availableCap = Math.max(0, DAILY_SESSION_XP_CAP - currentDayXp);
      awardedXp = Math.min(rawXp, availableCap);
      capped = awardedXp < rawXp;
      dailySessionXpAcc[localDStr] = currentDayXp + awardedXp;
    }

    ledgerRows.push({
      source_type: 'SESSION',
      source_key: sId,
      amount: awardedXp,
      awarded_for_date: localDStr,
      capped,
      meta: { rawXp, qualityScore, isOverlapping },
    });

    // Pomodoro block bonus
    const planned = s.planned_seconds;
    let endedEarly = Boolean(s.ended_early);
    if (planned && durSec < planned - 20) {
      endedEarly = true;
    }

    if (planned && !endedEarly && qualityScore >= 40.0) {
      ledgerRows.push({
        source_type: 'POMODORO_BLOCK',
        source_key: `pomodoro:${sId}`,
        amount: BONUS_POMODORO_BLOCK,
        awarded_for_date: localDStr,
        capped: false,
        meta: { planned_seconds: planned, pomodoro_index: s.pomodoro_index || 1 },
      });
    }
  }

  // 2. Simulate Streak
  let firstQualifyingStr = null;
  const sortedDays = Object.keys(dayFocusedSecAcc).sort();
  for (const dStr of sortedDays) {
    if (dayFocusedSecAcc[dStr] >= STREAK_QUALIFYING_SECONDS) {
      firstQualifyingStr = dStr;
      break;
    }
  }

  const streakInfo = simulateStreak(
    dayFocusedSecAcc,
    firstQualifyingStr,
    todayStr,
    currentHour
  );

  // 3. Daily Goal & Streak Day bonuses per calendar day
  const dailyGoalSec = dailyGoalMins * 60;
  let goalHitDaysCount = 0;
  let perfectDaysCount = 0;

  // Streak day simulation for bonus awards
  let simStreak = 0;
  let simFreezes = 0;
  if (firstQualifyingStr) {
    const simD = new Date(firstQualifyingStr);
    const tD = new Date(todayStr);

    while (simD <= tD) {
      const dStr = simD.toISOString().slice(0, 10);
      const foc = dayFocusedSecAcc[dStr] || 0;
      if (foc >= STREAK_QUALIFYING_SECONDS) {
        simStreak += 1;
        if (simStreak % STREAK_FREEZE_CADENCE === 0) {
          simFreezes = Math.min(MAX_HELD_FREEZES, simFreezes + 1);
        }

        const streakBonus = BONUS_STREAK_DAY_MULTIPLIER * Math.min(simStreak, MAX_STREAK_DAY_BONUS_DAYS);
        ledgerRows.push({
          source_type: 'STREAK_DAY',
          source_key: `streak_day:${dStr}`,
          amount: streakBonus,
          awarded_for_date: dStr,
          capped: false,
          meta: { streak_length: simStreak },
        });
      } else {
        if (simD < tD) {
          if (simFreezes > 0) {
            simFreezes -= 1;
          } else {
            simStreak = 0;
          }
        }
      }

      simD.setDate(simD.getDate() + 1);
    }
  }

  // Evaluate Daily Goal & Daily Quests for all days with sessions
  for (const [dStr, dSessions] of Object.entries(daySessionsMap)) {
    const dStudySec = dayStudySecAcc[dStr] || 0;
    const isGoalHit = dStudySec >= dailyGoalSec && dailyGoalSec > 0;
    if (isGoalHit) {
      goalHitDaysCount += 1;
      ledgerRows.push({
        source_type: 'DAILY_GOAL',
        source_key: `daily_goal:${dStr}`,
        amount: BONUS_DAILY_GOAL,
        awarded_for_date: dStr,
        capped: false,
        meta: { study_seconds: dStudySec, goal_seconds: dailyGoalSec },
      });
    }

    const dSessionIds = new Set(dSessions.map((s) => String(s.id || s.client_id)));
    const dEvents = events.filter((e) => dSessionIds.has(String(e.session_id)));
    const dayQuests = generateDailyQuests(userId, dStr);
    const evalQuests = evaluateDailyQuests(dayQuests, dSessions, dEvents);

    const allCompleted = evalQuests.length > 0 && evalQuests.every((q) => q.completed);
    if (allCompleted && isGoalHit) {
      perfectDaysCount += 1;
    }

    evalQuests.forEach((q) => {
      if (q.completed) {
        ledgerRows.push({
          source_type: 'QUEST',
          source_key: `quest:${q.code}:${dStr}`,
          amount: BONUS_QUEST,
          awarded_for_date: dStr,
          capped: false,
          meta: { quest_code: q.code, target: q.target, current: q.current },
        });
      }
    });
  }

  // 4. Badges Evaluation
  const badges = evaluateBadges(
    sortedSessions,
    events,
    profile,
    streakInfo,
    goalHitDaysCount,
    perfectDaysCount,
    tz
  );

  badges.forEach((b) => {
    if (b.earned) {
      ledgerRows.push({
        source_type: 'BADGE',
        source_key: `badge:${b.code}`,
        amount: b.xp_reward,
        awarded_for_date: todayStr,
        capped: false,
        meta: { code: b.code, tier: b.tier },
      });
    }
  });

  // 5. Total XP & Level
  const totalXp = ledgerRows.reduce((acc, r) => acc + r.amount, 0);
  const levelInfo = calculateLevel(totalXp);

  // Today's active quests
  const todaySessions = daySessionsMap[todayStr] || [];
  const todaySessionIds = new Set(todaySessions.map((s) => String(s.id || s.client_id)));
  const todayEvents = events.filter((e) => todaySessionIds.has(String(e.session_id)));
  const todayQuestsRaw = generateDailyQuests(userId, todayStr);
  const todayQuests = evaluateDailyQuests(todayQuestsRaw, todaySessions, todayEvents);

  const todayStudySec = dayStudySecAcc[todayStr] || 0;
  const todayGoalProgress = {
    today_study_seconds: todayStudySec,
    daily_goal_minutes: dailyGoalMins,
    percentage:
      dailyGoalMins > 0 ? Math.min(100, Math.round((todayStudySec / (dailyGoalMins * 60)) * 100)) : 0,
    is_hit: todayStudySec >= dailyGoalSec && dailyGoalSec > 0,
  };

  return {
    ledger_rows: ledgerRows,
    total_xp: totalXp,
    level: levelInfo.level,
    xp_into_level: levelInfo.xp_into_level,
    xp_for_next_level: levelInfo.xp_for_next_level,
    progress: levelInfo.progress,
    streak: {
      current: streakInfo.current_streak,
      longest: streakInfo.longest_streak,
      freezes_available: streakInfo.freezes_available,
      at_risk: streakInfo.at_risk,
      last_qualifying_date: streakInfo.last_qualifying_date,
      frozen_days_recent: streakInfo.frozen_days.slice(-5),
    },
    daily_goal: todayGoalProgress,
    today_quests: todayQuests,
    badges,
  };
}

export function diffState(beforeState, afterState) {
  if (!beforeState || !afterState) return null;

  const xpAwarded = [];
  const beforeKeys = new Set(beforeState.ledger_rows?.map((r) => r.source_key) || []);

  (afterState.ledger_rows || []).forEach((r) => {
    if (!beforeKeys.has(r.source_key)) {
      xpAwarded.push({
        type: r.source_type,
        amount: r.amount,
        capped: r.capped,
      });
    }
  });

  const totalXpAwarded = xpAwarded.reduce((acc, r) => acc + r.amount, 0);

  const beforeBadges = new Set((beforeState.badges || []).filter((b) => b.earned).map((b) => b.code));
  const newBadges = (afterState.badges || [])
    .filter((b) => b.earned && !beforeBadges.has(b.code))
    .map((b) => b.code);

  const questsCompleted = (afterState.today_quests || []).filter((q) => q.completed).map((q) => q.code);

  return {
    xp_awarded: xpAwarded,
    total_xp_awarded: totalXpAwarded,
    level_before: beforeState.level || 1,
    level_after: afterState.level || 1,
    leveled_up: (afterState.level || 1) > (beforeState.level || 1),
    new_badges: newBadges,
    streak: {
      before: beforeState.streak?.current || 0,
      after: afterState.streak?.current || 0,
    },
    freezes_earned: Math.max(
      0,
      (afterState.streak?.freezes_available || 0) - (beforeState.streak?.freezes_available || 0)
    ),
    quests_completed: questsCompleted,
  };
}
