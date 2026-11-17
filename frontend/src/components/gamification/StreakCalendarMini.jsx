/**
 * FocusMate AI - Streak Mini Calendar Component
 * Renders a row/grid of recent days showing qualifying study days, freeze saves, and rest days.
 */

import React from 'react';

export default function StreakCalendarMini({ days = [] }) {
  if (!days || days.length === 0) {
    return (
      <div className="text-xs font-mono text-slate-500 py-3 text-center">
        No streak activity recorded yet. Complete a 25-minute study block to light up your calendar!
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-xs font-mono text-slate-400">
        <span>Recent 30-Day Activity</span>
        <div className="flex items-center gap-3 text-[11px]">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400" />
            Qualifying (&ge;25m)
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-cyan-400" />
            Freeze Used
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-800" />
            Rest
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
        {days.slice(-35).map((d) => {
          let bgClass = 'bg-slate-800 border-slate-700/50';
          let tooltip = `${d.date}: ${d.minutes || 0}m study`;

          if (d.qualifies) {
            bgClass = 'bg-emerald-500 border-emerald-400 shadow-sm shadow-emerald-500/30';
            tooltip += ' (Streak Maintained!)';
          } else if (d.used_freeze) {
            bgClass = 'bg-cyan-500 border-cyan-300 shadow-sm shadow-cyan-500/40';
            tooltip += ' (Protected by Streak Freeze 🛡️)';
          } else if (d.is_today) {
            bgClass = 'bg-slate-700 border-cyan-400/80 ring-1 ring-cyan-400';
            tooltip += ' (Today)';
          }

          return (
            <div
              key={d.date}
              className={`w-6 h-6 rounded-md border flex items-center justify-center text-[10px] font-mono cursor-default transition-transform hover:scale-110 ${bgClass}`}
              title={tooltip}
            >
              {d.used_freeze ? '🛡️' : ''}
            </div>
          );
        })}
      </div>
    </div>
  );
}
