/**
 * FocusMate AI - Gamification Streak & Freeze Simulator
 */

import {
  STREAK_QUALIFYING_SECONDS,
  STREAK_FREEZE_CADENCE,
  MAX_HELD_FREEZES,
  STREAK_AT_RISK_HOUR,
} from './constants.js';

export function simulateStreak(
  dayFocusedSeconds = {},
  firstQualifyingDateStr = null,
  todayDateStr = '',
  currentLocalHour = 12
) {
  if (!firstQualifyingDateStr) {
    return {
      current_streak: 0,
      longest_streak: 0,
      freezes_available: 0,
      last_qualifying_date: null,
      at_risk: false,
      frozen_days: [],
      qualifying_days: [],
    };
  }

  const startD = new Date(firstQualifyingDateStr);
  const todayD = new Date(todayDateStr);

  let streak = 0;
  let longest = 0;
  let freezes = 0;
  const frozenDays = [];
  const qualifyingDays = [];
  let lastQualifying = null;

  const currD = new Date(startD);

  while (currD < todayD) {
    const dStr = currD.toISOString().slice(0, 10);
    const foc = dayFocusedSeconds[dStr] || 0;
    const qualifies = foc >= STREAK_QUALIFYING_SECONDS;

    if (qualifies) {
      streak += 1;
      if (streak % STREAK_FREEZE_CADENCE === 0) {
        freezes = Math.min(MAX_HELD_FREEZES, freezes + 1);
      }
      longest = Math.max(longest, streak);
      qualifyingDays.push(dStr);
      lastQualifying = dStr;
    } else {
      if (freezes > 0) {
        freezes -= 1;
        frozenDays.push(dStr);
      } else {
        streak = 0;
      }
    }

    currD.setDate(currD.getDate() + 1);
  }

  // Today
  const todayFoc = dayFocusedSeconds[todayDateStr] || 0;
  const todayQualifies = todayFoc >= STREAK_QUALIFYING_SECONDS;
  let atRisk = false;

  if (todayQualifies) {
    streak += 1;
    if (streak % STREAK_FREEZE_CADENCE === 0) {
      freezes = Math.min(MAX_HELD_FREEZES, freezes + 1);
    }
    longest = Math.max(longest, streak);
    qualifyingDays.push(todayDateStr);
    lastQualifying = todayDateStr;
  } else {
    if (streak > 0 && currentLocalHour >= STREAK_AT_RISK_HOUR) {
      atRisk = true;
    }
  }

  return {
    current_streak: streak,
    longest_streak: longest,
    freezes_available: freezes,
    last_qualifying_date: lastQualifying,
    at_risk: atRisk,
    frozen_days: frozenDays,
    qualifying_days: qualifyingDays,
  };
}
