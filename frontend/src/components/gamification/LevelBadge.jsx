/**
 * FocusMate AI - Level Badge Component
 * Displays level number, custom rank badge styling, and title.
 */

import React from 'react';

export default function LevelBadge({ level = 1, title = 'Novice', showTitle = true, size = 'md' }) {
  // Tier color styling
  let badgeColor = 'from-cyan-500 to-blue-600 text-cyan-200 border-cyan-400/40';
  if (level >= 61) {
    badgeColor = 'from-amber-400 via-rose-500 to-purple-600 text-amber-200 border-amber-400/50';
  } else if (level >= 41) {
    badgeColor = 'from-purple-500 to-indigo-600 text-purple-200 border-purple-400/50';
  } else if (level >= 26) {
    badgeColor = 'from-teal-400 to-emerald-600 text-teal-200 border-teal-400/50';
  } else if (level >= 11) {
    badgeColor = 'from-blue-500 to-cyan-600 text-blue-200 border-blue-400/50';
  }

  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
    lg: 'text-sm px-3.5 py-1.5 gap-2 font-bold',
  };

  return (
    <div
      className={`inline-flex items-center rounded-full bg-gradient-to-r ${badgeColor} border font-mono font-bold shadow-md shadow-cyan-950/30 ${sizeClasses[size] || sizeClasses.md}`}
    >
      <span className="text-white drop-shadow-sm">Lv.{level}</span>
      {showTitle && title && (
        <span className="opacity-90 font-sans font-medium text-[0.9em] border-l border-white/25 pl-1.5">
          {title}
        </span>
      )}
    </div>
  );
}
