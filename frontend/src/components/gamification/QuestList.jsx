/**
 * FocusMate AI - Daily Quest List Component
 * Renders the 3 daily quests with animated progress bars, reward pills, and completion checkmarks.
 */

import React from 'react';
import { motion } from 'framer-motion';

export default function QuestList({ quests = [], language = 'bn' }) {
  if (!quests || quests.length === 0) {
    return (
      <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-xs font-mono text-slate-500 text-center">
        No active quests for today. Check back tomorrow!
      </div>
    );
  }

  const completedCount = quests.filter((q) => q.is_completed).length;

  return (
    <div className="cyber-glass rounded-2xl border border-cyan-500/20 p-5 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg">📜</span>
          <h3 className="text-sm font-mono font-bold text-white uppercase tracking-wider">
            {language === 'bn' ? 'দৈনিক লক্ষ্য (Daily Quests)' : 'Daily Quests'}
          </h3>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="px-2 py-0.5 rounded-full bg-cyan-950 border border-cyan-500/30 text-cyan-300">
            {completedCount} / {quests.length} Completed
          </span>
          <span className="text-slate-500 hidden sm:inline">• Resets at midnight</span>
        </div>
      </div>

      {/* Quest Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {quests.map((quest) => {
          const title = language === 'bn' ? quest.title_bn : quest.title_en;
          const pct = Math.min(100, Math.max(0, Math.round((quest.current / quest.target) * 100)));

          return (
            <div
              key={quest.id || quest.key}
              className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 transition-all ${
                quest.is_completed
                  ? 'bg-emerald-950/30 border-emerald-500/40 shadow-sm shadow-emerald-500/10'
                  : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{quest.icon}</span>
                  <span className="text-xs font-mono font-bold text-slate-200 line-clamp-2">
                    {title}
                  </span>
                </div>
                <span
                  className={`text-[11px] font-mono px-2 py-0.5 rounded-md font-bold shrink-0 ${
                    quest.is_completed
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/25'
                  }`}
                >
                  +{quest.reward_xp} XP
                </span>
              </div>

              {/* Progress Bar & Numeric Indicator */}
              <div className="flex flex-col gap-1.5 mt-1">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-slate-400">
                    {quest.current} / {quest.target} {quest.unit}
                  </span>
                  {quest.is_completed ? (
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <span>✓</span> সম্পন্ন
                    </span>
                  ) : (
                    <span className="text-slate-500">{pct}%</span>
                  )}
                </div>

                <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden relative">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                    className={`h-full rounded-full ${
                      quest.is_completed
                        ? 'bg-gradient-to-r from-emerald-400 to-teal-400'
                        : 'bg-gradient-to-r from-cyan-400 to-blue-500'
                    }`}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
