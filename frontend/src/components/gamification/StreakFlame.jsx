/**
 * FocusMate AI - Streak Flame Component
 * Animated fire icon and streak counter with active glow.
 */

import React from 'react';
import { motion } from 'framer-motion';

export default function StreakFlame({ streak = 0, size = 'md' }) {
  const isHot = streak >= 7;
  const isBlazing = streak >= 30;

  const sizeClasses = {
    sm: 'text-xs gap-1',
    md: 'text-sm gap-1.5',
    lg: 'text-base gap-2 font-bold',
  };

  return (
    <div
      className={`inline-flex items-center font-mono font-bold select-none ${sizeClasses[size] || sizeClasses.md} ${
        streak > 0 ? 'text-amber-400' : 'text-slate-500'
      }`}
      title={`${streak} day study streak`}
    >
      <motion.span
        animate={
          streak > 0
            ? {
                scale: [1, 1.15, 1],
                rotate: [-2, 2, -2],
              }
            : {}
        }
        transition={{
          duration: 2.5,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="inline-block text-lg"
      >
        {isBlazing ? '🔥' : isHot ? '🔥' : streak > 0 ? '⚡' : '❄️'}
      </motion.span>
      <span>{streak}</span>
      <span className="text-[0.75em] uppercase text-slate-400 tracking-wider">
        {streak === 1 ? 'day' : 'days'}
      </span>
    </div>
  );
}
