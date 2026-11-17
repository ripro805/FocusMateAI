/**
 * FocusMate AI - Badge Grid Component
 * Category filters and responsive grid of achievement badges.
 */

import React, { useState } from 'react';
import BadgeCard from './BadgeCard.jsx';

const CATEGORIES = [
  { key: 'all', labelBn: 'সকল ব্যাজ', labelEn: 'All Badges' },
  { key: 'focus', labelBn: 'মনোযোগ', labelEn: 'Focus' },
  { key: 'habit', labelBn: 'অভ্যাস', labelEn: 'Habit' },
  { key: 'streak', labelBn: 'ধারাবাহিকতা', labelEn: 'Streak' },
  { key: 'mastery', labelBn: 'দক্ষতা', labelEn: 'Mastery' },
  { key: 'secret', labelBn: 'গোপন', labelEn: 'Secret' },
];

export default function BadgeGrid({ badges = [], language = 'bn', onSelectBadge }) {
  const [selectedCategory, setSelectedCategory] = useState('all');

  const filteredBadges = badges.filter((b) => {
    if (selectedCategory === 'all') return true;
    if (selectedCategory === 'secret') return b.is_secret;
    return b.category === selectedCategory;
  });

  const unlockedCount = badges.filter((b) => b.is_unlocked).length;

  return (
    <div className="cyber-glass rounded-2xl border border-cyan-500/20 p-5 flex flex-col gap-5">
      {/* Header & Stats */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">🏆</span>
          <div>
            <h3 className="text-sm font-mono font-bold text-white uppercase tracking-wider">
              {language === 'bn' ? 'অর্জিত ব্যাজসমূহ (Badges)' : 'Achievement Badges'}
            </h3>
            <span className="text-xs font-mono text-cyan-400">
              {unlockedCount} / {badges.length} Unlocked
            </span>
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-900/80 border border-slate-800 text-xs font-mono">
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.key;
            const label = language === 'bn' ? cat.labelBn : cat.labelEn;
            return (
              <button
                key={cat.key}
                onClick={() => setSelectedCategory(cat.key)}
                className={`px-3 py-1 rounded-lg transition-all ${
                  isSelected
                    ? 'bg-cyan-500/20 border border-cyan-400 text-cyan-300 font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filteredBadges.map((badge) => (
          <BadgeCard
            key={badge.code}
            badge={badge}
            language={language}
            onClick={onSelectBadge}
          />
        ))}
      </div>
    </div>
  );
}
