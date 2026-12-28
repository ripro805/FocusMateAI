/**
 * FocusMate AI - Gamification Badges Evaluator (Frontend)
 * Pure, deterministic evaluation of all 25 badge definitions matching backend engine 1:1.
 */

import { BADGE_DEFINITIONS, TIER_XP } from './constants.js';
import { getLocalDate } from '../analytics/tz.js';

export function evaluateBadges(
  sessions = [],
  events = [],
  profile = {},
  streakInfo = {},
  goalHitDaysCount = 0,
  perfectDaysCount = 0,
  tz = 'Asia/Dhaka'
) {
  const totalSessionsCount = sessions.length;
  const totalFocusedSec = sessions.reduce(
    (acc, s) => acc + (s.focused_seconds || 0) + (s.reading_seconds || 0),
    0
  );
  const totalFocusedHours = totalFocusedSec / 3600.0;

  // Subjects breakdown
  const subjectHours = {};
  const distinctSubjects = new Set();
  sessions.forEach((s) => {
    const sub = s.subject_id || (s.subject && s.subject.id);
    if (sub !== null && sub !== undefined) {
      distinctSubjects.add(sub);
      const fSec = (s.focused_seconds || 0) + (s.reading_seconds || 0);
      subjectHours[sub] = (subjectHours[sub] || 0) + fSec / 3600.0;
    }
  });

  const maxSubjectHours = Object.keys(subjectHours).length > 0 ? Math.max(...Object.values(subjectHours)) : 0.0;

  // Completed pomodoros
  const completedPomodoroBlocks = sessions.filter(
    (s) =>
      s.planned_seconds &&
      !s.ended_early &&
      ((s.focused_seconds || 0) + (s.reading_seconds || 0)) / (s.duration_seconds || 1) * 100 >= 40.0
  );

  const pomodorosByDay = {};
  completedPomodoroBlocks.forEach((pb) => {
    const dStr = getLocalDate(pb.ended_at, tz);
    pomodorosByDay[dStr] = (pomodorosByDay[dStr] || 0) + 1;
  });
  const maxPomodorosInSingleDay =
    Object.keys(pomodorosByDay).length > 0 ? Math.max(...Object.values(pomodorosByDay)) : 0;

  const safeEvents = Array.isArray(events) ? events : [];
  const totalBreaksTaken =
    safeEvents.filter((e) => e.type === 'break_end').length +
    sessions.reduce((acc, s) => acc + (s.breaks_taken || 0), 0);

  // Comeback gap
  let hasComeback = false;
  if (sessions.length >= 2) {
    const sortedDates = Array.from(new Set(sessions.map((s) => getLocalDate(s.ended_at, tz)))).sort();
    for (let i = 1; i < sortedDates.length; i++) {
      const d1 = new Date(sortedDates[i - 1]);
      const d2 = new Date(sortedDates[i]);
      const diffDays = Math.round((d2 - d1) / 86400000);
      if (diffDays >= 4) {
        hasComeback = true;
        break;
      }
    }
  }

  const hasCalibratedSession = sessions.some((s) => s.calibrated);
  const longestStreak = streakInfo.longest_streak || 0;

  return BADGE_DEFINITIONS.map((b) => {
    const code = b.code;
    let earned = false;
    let currentVal = 0;
    let targetVal = 1;
    let awardedSessionId = null;

    if (code === 'FIRST_LIGHT') {
      targetVal = 1;
      currentVal = totalSessionsCount;
      earned = currentVal >= targetVal;
      if (earned && sessions.length > 0) {
        awardedSessionId = String(sessions[0].id || sessions[0].client_id);
      }
    } else if (code === 'FIRST_DEEP_DIVE') {
      targetVal = 1;
      const matching = sessions.filter(
        (s) =>
          (s.duration_seconds || 0) >= 1500 &&
          ((s.focused_seconds || 0) + (s.reading_seconds || 0)) / (s.duration_seconds || 1) * 100 >= 70.0
      );
      currentVal = matching.length;
      earned = currentVal >= targetVal;
      if (earned) awardedSessionId = String(matching[0].id || matching[0].client_id);
    } else if (code === 'STEADY_MIND') {
      targetVal = 1;
      const matching = sessions.filter(
        (s) =>
          (s.duration_seconds || 0) >= 1800 &&
          ((s.focused_seconds || 0) + (s.reading_seconds || 0)) / (s.duration_seconds || 1) * 100 >= 80.0
      );
      currentVal = matching.length;
      earned = currentVal >= targetVal;
      if (earned) awardedSessionId = String(matching[0].id || matching[0].client_id);
    } else if (code === 'DEEP_FOCUS') {
      targetVal = 1;
      const matching = sessions.filter(
        (s) =>
          (s.duration_seconds || 0) >= 3600 &&
          ((s.focused_seconds || 0) + (s.reading_seconds || 0)) / (s.duration_seconds || 1) * 100 >= 85.0
      );
      currentVal = matching.length;
      earned = currentVal >= targetVal;
      if (earned) awardedSessionId = String(matching[0].id || matching[0].client_id);
    } else if (code === 'IRON_EYES') {
      targetVal = 1;
      const matching = sessions.filter(
        (s) =>
          (s.duration_seconds || 0) >= 1500 &&
          (s.alerts_level2 || 0) === 0 &&
          (s.alerts_level3 || 0) === 0 &&
          (s.drowsy_seconds || 0) === 0
      );
      currentVal = matching.length;
      earned = currentVal >= targetVal;
      if (earned) awardedSessionId = String(matching[0].id || matching[0].client_id);
    } else if (code === 'POMODORO_STARTER') {
      targetVal = 1;
      currentVal = completedPomodoroBlocks.length;
      earned = currentVal >= targetVal;
      if (earned) {
        awardedSessionId = String(completedPomodoroBlocks[0].id || completedPomodoroBlocks[0].client_id);
      }
    } else if (code === 'POMODORO_PRO') {
      targetVal = 4;
      currentVal = maxPomodorosInSingleDay;
      earned = currentVal >= targetVal;
    } else if (code === 'RESTED_MIND') {
      targetVal = 5;
      currentVal = totalBreaksTaken;
      earned = currentVal >= targetVal;
    } else if (code === 'STREAK_3') {
      targetVal = 3;
      currentVal = longestStreak;
      earned = currentVal >= targetVal;
    } else if (code === 'STREAK_7') {
      targetVal = 7;
      currentVal = longestStreak;
      earned = currentVal >= targetVal;
    } else if (code === 'STREAK_14') {
      targetVal = 14;
      currentVal = longestStreak;
      earned = currentVal >= targetVal;
    } else if (code === 'STREAK_30') {
      targetVal = 30;
      currentVal = longestStreak;
      earned = currentVal >= targetVal;
    } else if (code === 'STREAK_60') {
      targetVal = 60;
      currentVal = longestStreak;
      earned = currentVal >= targetVal;
    } else if (code === 'STREAK_100') {
      targetVal = 100;
      currentVal = longestStreak;
      earned = currentVal >= targetVal;
    } else if (code === 'GOAL_GETTER') {
      targetVal = 7;
      currentVal = goalHitDaysCount;
      earned = currentVal >= targetVal;
    } else if (code === 'HOURS_CLUB_10') {
      targetVal = 10;
      currentVal = Math.round(totalFocusedHours * 10) / 10;
      earned = currentVal >= targetVal;
    } else if (code === 'HOURS_CLUB_50') {
      targetVal = 50;
      currentVal = Math.round(totalFocusedHours * 10) / 10;
      earned = currentVal >= targetVal;
    } else if (code === 'HOURS_CLUB_100') {
      targetVal = 100;
      currentVal = Math.round(totalFocusedHours * 10) / 10;
      earned = currentVal >= targetVal;
    } else if (code === 'HOURS_CLUB_250') {
      targetVal = 250;
      currentVal = Math.round(totalFocusedHours * 10) / 10;
      earned = currentVal >= targetVal;
    } else if (code === 'SUBJECT_EXPLORER') {
      targetVal = 3;
      currentVal = distinctSubjects.size;
      earned = currentVal >= targetVal;
    } else if (code === 'SUBJECT_MASTER') {
      targetVal = 20;
      currentVal = Math.round(maxSubjectHours * 10) / 10;
      earned = currentVal >= targetVal;
    } else if (code === 'EARLY_BIRD') {
      targetVal = 1;
      const matching = sessions.filter((s) => {
        if ((s.duration_seconds || 0) < 1500) return false;
        const score =
          ((s.focused_seconds || 0) + (s.reading_seconds || 0)) / (s.duration_seconds || 1) * 100;
        if (score < 70.0) return false;
        const endHour = new Date(s.ended_at).getHours();
        return endHour < 9;
      });
      currentVal = matching.length;
      earned = currentVal >= targetVal;
      if (earned) awardedSessionId = String(matching[0].id || matching[0].client_id);
    } else if (code === 'COMEBACK') {
      targetVal = 1;
      currentVal = hasComeback ? 1 : 0;
      earned = hasComeback;
    } else if (code === 'CALIBRATED') {
      targetVal = 1;
      currentVal = hasCalibratedSession ? 1 : 0;
      earned = hasCalibratedSession;
    } else if (code === 'PERFECT_DAY') {
      targetVal = 1;
      currentVal = perfectDaysCount;
      earned = currentVal >= targetVal;
    } else if (code === 'PHONE_FREE_FOCUS') {
      targetVal = 1;
      const matching = sessions.filter(
        (s) =>
          (s.duration_seconds || 0) >= 1500 &&
          ((s.focused_seconds || 0) + (s.reading_seconds || 0)) / (s.duration_seconds || 1) * 100 >= 70.0 &&
          (s.phone_detection_active_seconds || 0) >= (s.duration_seconds || 0) * 0.9 &&
          (s.phone_seconds || 0) === 0
      );
      currentVal = matching.length;
      earned = currentVal >= targetVal;
      if (earned) awardedSessionId = String(matching[0].id || matching[0].client_id);
    } else if (code === 'POCKET_PRO') {
      targetVal = 10;
      const matching = sessions.filter(
        (s) =>
          (s.duration_seconds || 0) >= 1500 &&
          ((s.focused_seconds || 0) + (s.reading_seconds || 0)) / (s.duration_seconds || 1) * 100 >= 70.0 &&
          (s.phone_detection_active_seconds || 0) >= (s.duration_seconds || 0) * 0.9 &&
          (s.phone_seconds || 0) === 0
      );
      currentVal = matching.length;
      earned = currentVal >= targetVal;
      if (earned && matching.length >= 10) awardedSessionId = String(matching[9].id || matching[9].client_id);
    }

    const progress =
      targetVal > 0 ? Math.min(1.0, Math.max(0.0, currentVal / targetVal)) : earned ? 1.0 : 0.0;

    return {
      code,
      tier: b.tier,
      hidden: b.hidden,
      earned,
      progress: Number(progress.toFixed(4)),
      current: currentVal,
      target: targetVal,
      xp_reward: TIER_XP[b.tier],
      awarded_session_id: awardedSessionId,
    };
  });
}
