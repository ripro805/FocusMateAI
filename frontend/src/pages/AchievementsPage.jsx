/**
 * FocusMate AI - Achievements & Gamification Hub (AchievementsPage)
 * Displays Level progression, Streak health & freezes, Daily quests, 25 Badges, and XP ledger.
 */

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../i18n/I18nContext.jsx';
import { useGamification } from '../hooks/useGamification.js';
import LevelBadge from '../components/gamification/LevelBadge.jsx';
import StreakFlame from '../components/gamification/StreakFlame.jsx';
import FreezeChips from '../components/gamification/FreezeChips.jsx';
import StreakCalendarMini from '../components/gamification/StreakCalendarMini.jsx';
import QuestList from '../components/gamification/QuestList.jsx';
import BadgeGrid from '../components/gamification/BadgeGrid.jsx';
import XPHistoryList from '../components/gamification/XPHistoryList.jsx';
import RestNudge from '../components/gamification/RestNudge.jsx';
import ShareDialog from '../components/gamification/ShareDialog.jsx';
import { recomputeGamification } from '../api/gamification.js';

export default function AchievementsPage() {
  const { isAuthenticated, user, profile } = useAuth();
  const { locale } = useI18n();
  const { stats, quests, badges, streakCalendar, isLoading, error, refresh } = useGamification();

  const [isShareOpen, setIsShareOpen] = useState(false);
  const [selectedBadge, setSelectedBadge] = useState(null);
  const [isRecomputing, setIsRecomputing] = useState(false);
  const [recomputeMessage, setRecomputeMessage] = useState('');

  const language = locale || profile?.language || 'bn';

  const handleRecompute = async () => {
    if (!isAuthenticated) return;
    setIsRecomputing(true);
    setRecomputeMessage('');
    try {
      const res = await recomputeGamification();
      setRecomputeMessage(res.message || 'Gamification stats recomputed successfully!');
      refresh();
      setTimeout(() => setRecomputeMessage(''), 4000);
    } catch (err) {
      setRecomputeMessage(err.message || 'Recompute failed (Rate limit: 3/hour)');
      setTimeout(() => setRecomputeMessage(''), 5000);
    } finally {
      setIsRecomputing(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.05,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: 'easeOut' } },
  };

  const pct = Math.min(100, Math.max(0, Math.round((stats.level_progress || 0) * 100)));

  return (
    <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto p-4 lg:p-8 flex flex-col gap-6">
      {/* Share Modal */}
      <ShareDialog
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        initialData={{
          period: 'today',
          focusScore: 88,
          durationSeconds: stats.qualifying_days_count * 1500,
          streak: stats.current_streak,
          level: stats.level,
          studentName: profile?.displayName || user?.email?.split('@')[0] || 'Learner',
        }}
        language={language}
      />

      {/* Badge Detail Modal */}
      {selectedBadge && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-cyan-500/30 p-6 flex flex-col items-center text-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-slate-950 border border-cyan-500/40 flex items-center justify-center text-3xl">
              {selectedBadge.icon}
            </div>
            <div>
              <h3 className="text-base font-mono font-bold text-white">
                {language === 'bn' ? selectedBadge.name_bn || selectedBadge.name : selectedBadge.name}
              </h3>
              <span className="text-[11px] font-mono uppercase text-cyan-400 mt-1 inline-block">
                Tier: {selectedBadge.tier} • {selectedBadge.category}
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed font-sans">
              {language === 'bn' ? selectedBadge.desc_bn || selectedBadge.description : selectedBadge.description}
            </p>
            <div className="text-[11px] font-mono text-slate-400 pt-2 border-t border-slate-800 w-full">
              {selectedBadge.is_unlocked ? (
                <span className="text-emerald-400 font-bold">✓ অর্জন সম্পন্ন হয়েছে</span>
              ) : (
                <span>লকড — পড়াশোনা চালিয়ে আনলক করুন</span>
              )}
            </div>
            <button
              onClick={() => setSelectedBadge(null)}
              className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-mono text-white transition-colors"
            >
              বন্ধ করুন
            </button>
          </div>
        </div>
      )}

      {/* Wellbeing Rest Nudge if daily cap reached */}
      <RestNudge
        isCapReached={false}
        studyMinutesToday={0}
        language={language}
      />

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="flex flex-col gap-6"
      >
        {/* Hero Progression Banner */}
        <motion.div
          variants={itemVariants}
          className="cyber-glass rounded-3xl border border-cyan-500/30 p-6 md:p-8 flex flex-col lg:flex-row items-center justify-between gap-6 relative overflow-hidden shadow-2xl shadow-cyan-950/40"
        >
          <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
            {/* Big Level Emblem */}
            <div className="relative w-24 h-24 rounded-3xl bg-gradient-to-tr from-cyan-600 via-teal-500 to-blue-600 p-0.5 shadow-xl shadow-cyan-500/20 shrink-0">
              <div className="w-full h-full rounded-3xl bg-slate-950/90 flex flex-col items-center justify-center">
                <span className="text-[10px] font-mono text-cyan-400 font-bold uppercase tracking-widest">
                  Level
                </span>
                <span className="text-3xl font-mono font-black text-white">
                  {stats.level}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <h1 className="text-xl md:text-2xl font-mono font-black text-white tracking-wide">
                  {stats.level_title}
                </h1>
                <LevelBadge level={stats.level} title={stats.level_title} showTitle={false} size="sm" />
              </div>

              {/* XP Progress Bar */}
              <div className="flex flex-col gap-1.5 w-64 sm:w-80">
                <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                  <span>{stats.current_xp_in_level} XP</span>
                  <span className="text-cyan-400 font-bold">{pct}%</span>
                  <span>{stats.xp_needed_for_next} XP</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden relative">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 via-teal-400 to-emerald-400 rounded-full transition-all duration-600"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono text-slate-500">
                  Total Experience: {stats.total_xp.toLocaleString()} XP
                </span>
              </div>
            </div>
          </div>

          {/* Right Hero Stats: Streak & Actions */}
          <div className="flex flex-col items-center lg:items-end gap-3 shrink-0">
            <div className="flex items-center gap-4 p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
              <div className="flex flex-col items-center px-2">
                <span className="text-[10px] font-mono text-slate-400 uppercase">Current Streak</span>
                <StreakFlame streak={stats.current_streak} size="lg" />
              </div>
              <div className="w-px h-10 bg-slate-800" />
              <div className="flex flex-col items-center px-2">
                <span className="text-[10px] font-mono text-slate-400 uppercase">Longest</span>
                <span className="text-sm font-mono font-bold text-slate-300">
                  🏆 {stats.longest_streak} days
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <FreezeChips available={stats.freezes_available} max={2} />
              <button
                onClick={() => setIsShareOpen(true)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors shadow-md shadow-cyan-500/20 flex items-center gap-1.5"
              >
                <span>🎨</span> Share Card
              </button>
              {isAuthenticated && (
                <button
                  onClick={handleRecompute}
                  disabled={isRecomputing}
                  className="px-3 py-1.5 rounded-xl text-xs font-mono border border-slate-700 text-slate-400 hover:text-white disabled:opacity-40"
                  title="Recompute XP & Badges from full session history"
                >
                  {isRecomputing ? '...' : '🔄'}
                </button>
              )}
            </div>

            {recomputeMessage && (
              <span className="text-[11px] font-mono text-cyan-400">
                {recomputeMessage}
              </span>
            )}
          </div>
        </motion.div>

        {/* Daily Quests Section */}
        <motion.div variants={itemVariants}>
          <QuestList quests={quests} language={language} />
        </motion.div>

        {/* Streak Mini Calendar */}
        <motion.div variants={itemVariants} className="cyber-glass rounded-2xl border border-cyan-500/20 p-5">
          <StreakCalendarMini days={streakCalendar} />
        </motion.div>

        {/* Badges Grid */}
        <motion.div variants={itemVariants}>
          <BadgeGrid
            badges={badges}
            language={language}
            onSelectBadge={setSelectedBadge}
          />
        </motion.div>

        {/* XP Ledger History */}
        <motion.div variants={itemVariants}>
          <XPHistoryList isAuthenticated={isAuthenticated} language={language} />
        </motion.div>
      </motion.div>
    </main>
  );
}
