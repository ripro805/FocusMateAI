/**
 * FocusMate AI - Pomodoro Break Screen
 * Peaceful breathing orb, camera-off privacy badge, countdown, and rotating eye exercises.
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { EYE_EXERCISES } from '../../i18n/gamification.js';

export default function BreakScreen({
  isLongBreak = false,
  remainingSeconds = 0,
  onSkipBreak,
  onExtendBreak,
  extensionsCount = 0,
  language = 'bn',
}) {
  const [exerciseIndex, setExerciseIndex] = useState(0);

  // Rotate eye exercise every 25 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setExerciseIndex((prev) => (prev + 1) % EYE_EXERCISES.length);
    }, 25000);
    return () => clearInterval(timer);
  }, []);

  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  const timeFormatted = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

  const currentExercise = EYE_EXERCISES[exerciseIndex] || EYE_EXERCISES[0];
  const exerciseTitle = language === 'bn' ? currentExercise.titleBn : currentExercise.titleEn;
  const exerciseDesc = language === 'bn' ? currentExercise.descBn : currentExercise.descEn;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      className="cyber-glass rounded-2xl border border-emerald-500/30 p-6 md:p-8 flex flex-col items-center text-center relative overflow-hidden shadow-2xl shadow-emerald-950/40"
    >
      {/* Background ambient glow */}
      <div className="absolute -top-24 -left-24 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header Badge */}
      <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-mono font-medium mb-4">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        {isLongBreak ? '🌴 LONG RECOVERY BREAK' : '☕ SHORT EYE BREAK'}
      </div>

      {/* Breathing Guide Orb */}
      <div className="relative my-4 flex items-center justify-center">
        <motion.div
          animate={{
            scale: [1, 1.28, 1.28, 1],
            opacity: [0.35, 0.7, 0.7, 0.35],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: 'easeInOut',
            times: [0, 0.45, 0.55, 1],
          }}
          className="absolute w-44 h-44 rounded-full bg-gradient-to-tr from-emerald-500/20 to-teal-400/25 blur-xl"
        />

        <motion.div
          animate={{
            scale: [1, 1.22, 1.22, 1],
            borderColor: ['rgba(16, 185, 129, 0.4)', 'rgba(45, 212, 191, 0.8)', 'rgba(45, 212, 191, 0.8)', 'rgba(16, 185, 129, 0.4)'],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: 'easeInOut',
            times: [0, 0.45, 0.55, 1],
          }}
          className="w-36 h-36 rounded-full border-2 border-emerald-400/40 cyber-glass flex flex-col items-center justify-center shadow-inner relative z-10"
        >
          <span className="text-3xl font-mono font-bold text-white tracking-wider">
            {timeFormatted}
          </span>
          <span className="text-[10px] font-mono text-emerald-300 uppercase tracking-widest mt-1">
            Rest Eyes
          </span>
        </motion.div>
      </div>

      {/* Camera Off Privacy Assurance */}
      <div className="flex items-center gap-2 text-xs text-slate-300 font-mono my-2 px-3 py-1.5 rounded-lg bg-slate-900/60 border border-slate-700/50">
        <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
        <span>ক্যামেরা বন্ধ রয়েছে — সম্পূর্ণ নিরাপদ ও প্রাইভেট</span>
      </div>

      {/* Rotating Eye & Posture Exercise Box */}
      <div className="w-full max-w-md my-4 p-4 rounded-xl bg-slate-900/70 border border-emerald-500/20 text-left">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-mono font-bold text-emerald-300 flex items-center gap-1.5">
            <span className="text-base">{currentExercise.icon}</span>
            {exerciseTitle}
          </span>
          <span className="text-[10px] font-mono text-slate-400">
            {exerciseIndex + 1} / {EYE_EXERCISES.length}
          </span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          {exerciseDesc}
        </p>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3 mt-2">
        <button
          onClick={onExtendBreak}
          disabled={extensionsCount >= 2}
          className="px-4 py-2 rounded-xl text-xs font-mono font-medium border border-teal-500/40 text-teal-300 hover:bg-teal-500/10 disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
          title="Extend break by 2 minutes (max 2 times)"
        >
          +২ মিনিট বিরতি ({extensionsCount}/২)
        </button>

        <button
          onClick={onSkipBreak}
          className="px-5 py-2 rounded-xl text-xs font-mono font-semibold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors shadow-lg shadow-emerald-500/20"
        >
          বিরতি শেষ করুন (Focus) &rarr;
        </button>
      </div>
    </motion.div>
  );
}
