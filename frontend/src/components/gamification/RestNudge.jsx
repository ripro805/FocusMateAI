/**
 * FocusMate AI - Wellbeing Rest Nudge Component
 * Non-guilt, supportive banner shown when daily cap is reached or study hours exceed safe limits.
 */

import React from 'react';
import { motion } from 'framer-motion';

export default function RestNudge({
  isCapReached = false,
  studyMinutesToday = 0,
  onDismiss,
  language = 'bn',
}) {
  const isOverworked = studyMinutesToday >= 360; // 6 hours

  if (!isCapReached && !isOverworked) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="p-4 rounded-2xl bg-gradient-to-r from-teal-950/60 via-slate-900 to-indigo-950/60 border border-teal-500/30 text-teal-200 text-xs font-mono flex items-start justify-between gap-4 shadow-lg shadow-teal-950/30 my-4"
    >
      <div className="flex items-start gap-3">
        <span className="text-2xl mt-0.5">🌱</span>
        <div className="flex flex-col gap-1">
          <span className="font-bold text-white tracking-wide flex items-center gap-2">
            {language === 'bn' ? 'সুস্থতা ও বিশ্রামের আহ্বান' : 'Wellbeing Reminder'}
            {isCapReached && (
              <span className="px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 text-[10px] font-normal border border-teal-500/30">
                Daily XP Cap Reached (1,000 XP)
              </span>
            )}
          </span>
          <p className="text-slate-300 leading-relaxed font-sans text-xs">
            {language === 'bn'
              ? 'আজ আপনি চমৎকার অধ্যবসায় দেখিয়েছেন! দীর্ঘক্ষণ পড়াশোনার পর মস্তিষ্ক তথ্য প্রক্রিয়াজাত করার জন্য ঘুমের প্রয়োজন হয়। চোখের ক্লান্তি দূর করতে আজকের মতো বই বন্ধ রেখে বিশ্রাম নিন।'
              : 'You have done outstanding work today! Your brain consolidates memory during rest and sleep. Step away, hydrate, and rest your eyes.'}
          </p>
        </div>
      </div>

      {onDismiss && (
        <button
          onClick={onDismiss}
          className="text-slate-400 hover:text-white p-1 rounded-lg shrink-0"
        >
          ✕
        </button>
      )}
    </motion.div>
  );
}
