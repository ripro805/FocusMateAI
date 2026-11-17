/**
 * FocusMate AI - Gamification XP Calculator & Overlap Guard
 */

import {
  MIN_SESSION_DURATION_FOR_XP,
  MIN_QUALITY_SCORE_FOR_XP,
  MAX_BASE_FOCUSED_MINUTES,
  BASE_XP_PER_FOCUSED_MINUTE,
  QUALITY_MULTIPLIERS,
  OVERLAP_DISQUALIFY_THRESHOLD,
} from './constants.js';

export function calculateSessionBaseXP(session) {
  const duration = session.duration_seconds || 0;
  const focusedTime = (session.focused_seconds || 0) + (session.reading_seconds || 0);
  const qualityScore = duration > 0 ? Number(((focusedTime / duration) * 100).toFixed(1)) : 0.0;

  if (duration < MIN_SESSION_DURATION_FOR_XP || qualityScore < MIN_QUALITY_SCORE_FOR_XP) {
    return { rawXp: 0, qualityScore, isEligible: false };
  }

  const focusedMinutes = focusedTime / 60.0;
  const base = Math.min(focusedMinutes, MAX_BASE_FOCUSED_MINUTES) * BASE_XP_PER_FOCUSED_MINUTE;

  let multiplier = 0.0;
  for (const [minScore, mult] of QUALITY_MULTIPLIERS) {
    if (qualityScore >= minScore) {
      multiplier = mult;
      break;
    }
  }

  const rawXp = Math.floor(base * multiplier);
  return { rawXp, qualityScore, isEligible: true };
}

export function checkOverlap(targetSession, priorSessions) {
  const tStart = new Date(targetSession.started_at).getTime() / 1000;
  const tEnd = new Date(targetSession.ended_at).getTime() / 1000;
  const tDur = targetSession.duration_seconds || (tEnd - tStart);
  if (tDur <= 0) return false;

  for (const prior of priorSessions) {
    const pStart = new Date(prior.started_at).getTime() / 1000;
    const pEnd = new Date(prior.ended_at).getTime() / 1000;

    const overlapStart = Math.max(tStart, pStart);
    const overlapEnd = Math.min(tEnd, pEnd);
    const overlapSec = Math.max(0, overlapEnd - overlapStart);

    if (overlapSec > OVERLAP_DISQUALIFY_THRESHOLD * tDur) {
      return true;
    }
  }

  return false;
}
