/**
 * FocusMate AI - Post-Session Rewards Celebration Modal
 * Confetti explosion, animated XP count-up, level-up burst, new badge reveals, and share button.
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Confetti from './Confetti.jsx';
import LevelBadge from './LevelBadge.jsx';

export default function RewardsModal({
  isOpen = false,
  rewards = null,
  sessionData = null,
  onClose,
  onOpenShareCard,
  language = 'bn',
}) {
  const [displayedXp, setDisplayedXp] = useState(0);

  const xpEarned = rewards?.xp_earned ?? rewards?.xpEarned ?? 0;
  const isCapped = rewards?.capped ?? false;
  const leveledUp = rewards?.leveled_up ?? rewards?.leveledUp ?? false;
  const newLevel = rewards?.new_level ?? rewards?.newLevel;
  const newBadges = rewards?.new_badges ?? rewards?.newBadges ?? [];
  const streakApplied = rewards?.streak_applied ?? rewards?.streak;

  // XP count-up animation
  useEffect(() => {
    if (!isOpen || xpEarned <= 0) {
      setDisplayedXp(xpEarned);
      return;
    }

    let start = 0;
    const duration = 1200;
    const startTime = performance.now();

    const animateCount = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const current = Math.floor(progress * xpEarned);
      setDisplayedXp(current);

      if (progress < 1) {
        requestAnimationFrame(animateCount);
      } else {
        setDisplayedXp(xpEarned);
      }
    };

    const id = requestAnimationFrame(animateCount);
    return () => cancelAnimationFrame(id);
  }, [isOpen, xpEarned]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      {/* Confetti Explosion */}
      {(xpEarned > 0 || leveledUp || newBadges.length > 0) && (
        <Confetti durationMs={4000} particleCount={90} />
      )}

      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="w-full max-w-md rounded-3xl border border-cyan-500/30 bg-slate-900/95 p-6 md:p-8 shadow-2xl flex flex-col items-center text-center gap-5 text-slate-100 relative overflow-hidden my-6"
      >
        {/* Ambient Top Glow */}
        <div className="absolute -top-20 inset-x-0 h-40 bg-gradient-to-b from-cyan-500/20 to-transparent blur-2xl pointer-events-none" />

        {/* Celebration Title */}
        <div className="flex flex-col items-center gap-1.5 relative z-10">
          <span className="text-4xl animate-bounce">🎉</span>
          <h2 className="text-xl md:text-2xl font-black text-white">
            {language === 'bn' ? 'দারুণ এক সেশন সম্পন্ন!' : 'Session Completed!'}
          </h2>
          <span className="text-xs font-mono text-cyan-400">
            {language === 'bn' ? 'অধ্যবসায় ও একাগ্রতার পুরস্কার' : 'Reward for Dedication & Focus'}
          </span>
        </div>

        {/* Level Up Banner */}
        {leveledUp && newLevel && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/20 via-purple-500/20 to-cyan-500/20 border border-amber-400/40 flex flex-col items-center gap-1 shadow-lg shadow-amber-500/10"
          >
            <span className="text-xs font-mono font-bold text-amber-300 uppercase tracking-widest flex items-center gap-1.5">
              <span>⭐</span> LEVEL UP! <span>⭐</span>
            </span>
            <LevelBadge level={newLevel} title="Advanced Rank" size="lg" />
          </motion.div>
        )}

        {/* XP Counter Box */}
        <div className="w-full p-4 rounded-2xl bg-slate-950/70 border border-cyan-500/20 flex flex-col items-center gap-1">
          <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">
            {language === 'bn' ? 'অর্জিত অভিজ্ঞতা (XP)' : 'XP Earned'}
          </span>
          <span className="text-4xl font-mono font-black bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400 bg-clip-text text-transparent">
            +{displayedXp} XP
          </span>
          {isCapped && (
            <span className="text-[10px] font-mono text-amber-300 bg-amber-950/80 px-2 py-0.5 rounded-full border border-amber-500/30 mt-1">
              আজকের ১,০০০ এক্সপি ক্যাপ পূরণ হয়েছে 🛡️
            </span>
          )}
        </div>

        {/* New Badges Awarded */}
        {newBadges.length > 0 && (
          <div className="w-full flex flex-col gap-2">
            <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">
              {language === 'bn' ? 'নতুন অর্জিত ব্যাজ!' : 'New Badges Unlocked!'}
            </span>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {newBadges.map((b) => (
                <div
                  key={b.code}
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-400/40 text-amber-200 text-xs font-mono font-bold flex items-center gap-2 shadow-sm"
                >
                  <span className="text-lg">🏆</span>
                  <span>{b.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Streak Update Notice */}
        {streakApplied !== undefined && streakApplied > 0 && (
          <div className="flex items-center gap-2 text-xs font-mono text-amber-300">
            <span className="text-base">🔥</span>
            <span>
              {language === 'bn'
                ? `${streakApplied} দিনের স্ট্রিক বজায় রয়েছে!`
                : `${streakApplied} Day Streak Maintained!`}
            </span>
          </div>
        )}

        {/* Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full pt-2">
          <button
            onClick={onOpenShareCard}
            className="w-full sm:flex-1 py-2.5 px-4 rounded-xl text-xs font-mono font-bold border border-cyan-400/50 text-cyan-300 hover:bg-cyan-500/10 transition-colors flex items-center justify-center gap-1.5"
          >
            <span>🎨</span> {language === 'bn' ? 'শেয়ার কার্ড তৈরি' : 'Create Share Card'}
          </button>
          <button
            onClick={onClose}
            className="w-full sm:flex-1 py-2.5 px-4 rounded-xl text-xs font-mono font-bold bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 hover:brightness-110 shadow-lg shadow-cyan-500/25 transition-all"
          >
            {language === 'bn' ? 'চালিয়ে যান &rarr;' : 'Continue &rarr;'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
