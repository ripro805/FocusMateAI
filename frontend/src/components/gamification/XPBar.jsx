/**
 * FocusMate AI - XP Navbar Indicator
 * Compact navbar widget showing level, XP progress bar, and streak flame.
 */

import React from 'react';
import { Link } from 'react-router-dom';
import LevelBadge from './LevelBadge.jsx';
import StreakFlame from './StreakFlame.jsx';

export default function XPBar({ stats = {}, showStreak = true }) {
  const {
    level = 1,
    level_title = 'Novice',
    current_xp_in_level = 0,
    xp_needed_for_next = 100,
    level_progress = 0,
    current_streak = 0,
    total_xp = 0,
  } = stats;

  const pct = Math.min(100, Math.max(0, Math.round(level_progress * 100)));

  return (
    <Link
      to="/achievements"
      className="group flex items-center gap-3 px-3 py-1.5 rounded-xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 hover:border-cyan-500/40 transition-all text-xs font-mono"
      title={`Total XP: ${total_xp.toLocaleString()} • Click to view Achievements & Quests`}
    >
      <LevelBadge level={level} title={level_title} size="sm" />

      {/* Progress bar towards next level */}
      <div className="hidden sm:flex flex-col gap-1 w-24 md:w-32">
        <div className="flex items-center justify-between text-[10px] text-slate-400 font-medium">
          <span>{current_xp_in_level} XP</span>
          <span>{xp_needed_for_next}</span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden relative">
          <div
            className="h-full bg-gradient-to-r from-cyan-400 to-teal-400 rounded-full transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Streak Flame */}
      {showStreak && (
        <div className="border-l border-slate-700/60 pl-2.5">
          <StreakFlame streak={current_streak} size="sm" />
        </div>
      )}
    </Link>
  );
}
