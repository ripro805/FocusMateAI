/**
 * FocusMate AI - Gamification Levels Engine
 * Cumulative XP required to reach level L: round(120 * (L - 1)^1.6).
 */

import {
  MAX_LEVEL,
  LEVEL_EXPONENT,
  LEVEL_BASE_MULTIPLIER,
} from './constants.js';

export function xpForLevel(level) {
  if (level <= 1) return 0;
  return Math.round(LEVEL_BASE_MULTIPLIER * Math.pow(level - 1, LEVEL_EXPONENT));
}

export function calculateLevel(totalXp) {
  let xp = totalXp || 0;
  if (xp < 0) xp = 0;

  let level = 1;
  for (let l = 1; l <= MAX_LEVEL; l++) {
    if (xp >= xpForLevel(l)) {
      level = l;
    } else {
      break;
    }
  }

  const reqCurrent = xpForLevel(level);
  if (level >= MAX_LEVEL) {
    return {
      level: MAX_LEVEL,
      xp_into_level: xp - reqCurrent,
      xp_for_next_level: 0,
      progress: 1.0,
      total_xp: xp,
    };
  }

  const reqNext = xpForLevel(level + 1);
  const span = reqNext - reqCurrent;
  const into = xp - reqCurrent;
  const progress = span > 0 ? Number((into / span).toFixed(4)) : 0.0;

  return {
    level,
    xp_into_level: into,
    xp_for_next_level: span,
    progress: Math.min(1.0, Math.max(0.0, progress)),
    total_xp: xp,
  };
}
