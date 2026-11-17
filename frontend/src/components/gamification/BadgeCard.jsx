/**
 * FocusMate AI - Badge Card Component
 * Displays unlocked, locked, or secret badges with tier styling.
 */

import React from 'react';

const TIER_COLORS = {
  bronze: 'from-amber-700/20 to-orange-800/10 border-amber-600/30 text-amber-300',
  silver: 'from-slate-400/20 to-slate-600/10 border-slate-400/30 text-slate-200',
  gold: 'from-amber-400/20 to-yellow-600/10 border-amber-400/40 text-amber-200',
  diamond: 'from-cyan-400/25 to-blue-600/15 border-cyan-400/50 text-cyan-200',
};

const TIER_PILLS = {
  bronze: 'bg-amber-900/40 text-amber-400 border-amber-600/40',
  silver: 'bg-slate-800 text-slate-300 border-slate-600/40',
  gold: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  diamond: 'bg-cyan-500/25 text-cyan-300 border-cyan-400/50',
};

export default function BadgeCard({ badge, language = 'bn', onClick }) {
  const isUnlocked = badge.is_unlocked;
  const isSecret = badge.is_secret && !isUnlocked;

  const tierStyle = TIER_COLORS[badge.tier] || TIER_COLORS.bronze;
  const pillStyle = TIER_PILLS[badge.tier] || TIER_PILLS.bronze;

  const title = isSecret
    ? '???'
    : language === 'bn'
    ? badge.name_bn || badge.name
    : badge.name;

  const description = isSecret
    ? (language === 'bn' ? 'গোপন অর্জন — পড়াশোনা চালিয়ে নতুন রেকর্ড গড়ুন!' : 'Secret achievement — keep studying to uncover!')
    : language === 'bn'
    ? badge.desc_bn || badge.description
    : badge.description;

  return (
    <div
      onClick={() => onClick && onClick(badge)}
      className={`relative p-4 rounded-xl border flex flex-col justify-between gap-3 transition-all cursor-pointer select-none ${
        isUnlocked
          ? `bg-gradient-to-br ${tierStyle} shadow-lg shadow-black/40 hover:scale-[1.02]`
          : 'bg-slate-900/40 border-slate-800/70 opacity-60 hover:opacity-85'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl border ${
              isUnlocked
                ? 'bg-slate-950/60 border-cyan-400/30 shadow-inner'
                : 'bg-slate-900 border-slate-800 grayscale'
            }`}
          >
            {isSecret ? '🔒' : badge.icon}
          </div>
          <div>
            <h4 className="text-xs font-mono font-bold text-white tracking-wide">
              {title}
            </h4>
            <span className={`inline-block text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border mt-1 ${pillStyle}`}>
              {badge.tier}
            </span>
          </div>
        </div>
      </div>

      <p className="text-[11px] text-slate-300 leading-relaxed line-clamp-2">
        {description}
      </p>

      {/* Footer: Date or Progress */}
      <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px] font-mono">
        {isUnlocked ? (
          <span className="text-emerald-400 font-medium flex items-center gap-1">
            <span>✓</span> {badge.awarded_at ? new Date(badge.awarded_at).toLocaleDateString() : 'Unlocked'}
          </span>
        ) : (
          <span className="text-slate-500">
            {badge.progress !== undefined ? `${Math.round(badge.progress * 100)}% progress` : 'Locked'}
          </span>
        )}
        <span className="text-slate-500 uppercase">{badge.category}</span>
      </div>
    </div>
  );
}
