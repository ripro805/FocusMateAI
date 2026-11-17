/**
 * FocusMate AI - Streak Freeze Chips Component
 * Visual indicators for active/available streak freezes (max 2).
 */

import React from 'react';

export default function FreezeChips({ available = 2, max = 2 }) {
  return (
    <div
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-cyan-950/40 border border-cyan-500/20 text-xs font-mono text-cyan-300"
      title={`${available} of ${max} streak freezes available. Freezes automatically protect your streak when life gets busy.`}
    >
      <span className="text-cyan-400">🛡️ Freezes:</span>
      <div className="flex items-center gap-1">
        {Array.from({ length: max }).map((_, idx) => {
          const isArmed = idx < available;
          return (
            <span
              key={idx}
              className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[10px] ${
                isArmed
                  ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm shadow-cyan-400/50'
                  : 'border border-slate-700 bg-slate-800 text-slate-500'
              }`}
            >
              {isArmed ? '✓' : ''}
            </span>
          );
        })}
      </div>
    </div>
  );
}
