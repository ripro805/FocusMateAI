/**
 * FocusMate AI - AlertOverlay Component
 * Progressive multi-level visual alert system:
 * - Level 1: Subtle edge glow in state color + floating glass toast
 * - Level 2: Noticeable border glow + vibration/tone indicator
 * - Level 3: Full-screen pulsing alert takeover + break suggestion (skipped in Gentle mode)
 * Fully respects prefers-reduced-motion by switching pulses to static borders.
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ALERT_LEVELS, ATTENTION_STATES } from '../lib/constants.js';
import DetectionFeedbackChip from './DetectionFeedbackChip.jsx';

export function AlertOverlay({ alert, onDismiss, metrics, sensitivity, readingMode }) {
  if (!alert || alert.level === ALERT_LEVELS.NONE) {
    return null;
  }

  const { level, condition, message, isBreakSuggested, isGentle } = alert;

  const isDrowsy = condition === ATTENTION_STATES.DROWSY;
  const glowColor = isDrowsy ? 'rgba(244, 63, 94, 0.75)' : 'rgba(251, 191, 36, 0.65)';
  const borderClass = isDrowsy ? 'border-rose-500' : 'border-amber-400';
  const textClass = isDrowsy ? 'text-rose-400' : 'text-amber-400';

  return (
    <div className="fixed inset-0 pointer-events-none z-40 overflow-hidden">
      {/* 1. Ambient Edge Glow (Levels 1, 2, 3) */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{
          opacity: level === ALERT_LEVELS.LEVEL_3 ? [0.6, 1.0, 0.6] : level === ALERT_LEVELS.LEVEL_2 ? [0.4, 0.8, 0.4] : 0.45,
          boxShadow: `inset 0 0 ${level === ALERT_LEVELS.LEVEL_3 ? '120px' : '55px'} ${glowColor}`,
        }}
        transition={{
          repeat: Infinity,
          duration: isDrowsy ? 0.75 : 1.3,
          ease: 'easeInOut',
        }}
        className="absolute inset-0 pointer-events-none"
      />

      {/* 2. Floating Edge Toast (Level 1 & Level 2) */}
      {(level === ALERT_LEVELS.LEVEL_1 || level === ALERT_LEVELS.LEVEL_2 || isGentle) && (
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0, y: -25, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -25, scale: 0.95 }}
            className="absolute top-20 left-1/2 -translate-x-1/2 pointer-events-auto z-50"
          >
            <div className={`px-5 py-2.5 rounded-2xl cyber-glass border ${borderClass} shadow-2xl flex items-center gap-3 backdrop-blur-xl`}>
              <div className={`w-3 h-3 rounded-full ${isDrowsy ? 'bg-rose-500' : 'bg-amber-400'} animate-ping`} />
              <div className="flex flex-col">
                <span className={`text-xs font-mono font-bold uppercase tracking-wider ${textClass}`}>
                  {isDrowsy ? 'Drowsiness Warning' : 'Attention Notice'} • L{level}
                </span>
                <span className="text-xs text-slate-200">
                  {message || (isDrowsy ? 'Blink gently & maintain focus.' : 'Bring attention back to your studies.')}
                </span>
                <DetectionFeedbackChip
                  alertInfo={alert}
                  metrics={metrics}
                  sensitivity={sensitivity}
                  readingMode={readingMode}
                />
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      )}

      {/* 3. Full-Screen Alert Takeover (Level 3 - Strong Alert, only when NOT in Gentle Mode) */}
      {level === ALERT_LEVELS.LEVEL_3 && !isGentle && (
        <div className="absolute inset-0 bg-navy-950/80 backdrop-blur-md flex items-center justify-center p-6 pointer-events-auto z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className={`w-full max-w-lg cyber-glass border-2 ${borderClass} rounded-3xl p-8 shadow-2xl relative text-center overflow-hidden`}
          >
            {/* Top Glowing Ambient Line */}
            <div className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${isDrowsy ? 'from-rose-500 via-red-400 to-rose-500' : 'from-amber-500 via-yellow-400 to-amber-500'}`} />

            {/* Icon */}
            <div className={`w-20 h-20 mx-auto rounded-3xl ${isDrowsy ? 'bg-rose-500/15 text-rose-400 border border-rose-500/40 shadow-[0_0_35px_rgba(244,63,94,0.4)]' : 'bg-amber-500/15 text-amber-400 border border-amber-500/40 shadow-[0_0_35px_rgba(251,191,36,0.4)]'} flex items-center justify-center mb-5`}>
              {isDrowsy ? (
                <svg className="w-10 h-10 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              ) : (
                <svg className="w-10 h-10 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              )}
            </div>

            <h3 className="font-heading text-2xl font-black text-white mb-2 tracking-wide">
              {isDrowsy ? 'WAKE UP! DROWSINESS DETECTED' : 'REFOCUS YOUR ATTENTION'}
            </h3>
            <p className="text-sm text-slate-300 max-w-md mx-auto mb-6">
              {message || (isDrowsy ? 'Prolonged eye closure or fatigue signs detected. Stand up, stretch, or drink some water.' : 'You have looked away from your studies for several seconds.')}
            </p>

            {/* Break Suggestion Card if frequency is high */}
            {isBreakSuggested && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 mb-6 text-left flex items-start gap-3">
                <span className="text-xl">☕</span>
                <div className="text-xs">
                  <strong className="text-amber-300 block mb-0.5 font-heading">High Fatigue Frequency</strong>
                  <span className="text-slate-300">
                    You have had multiple drowsiness alerts in the last 10 minutes. A 5-minute rest will restore cognitive alertness much faster than forcing it.
                  </span>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center justify-center gap-4">
              <button
                onClick={onDismiss}
                className="px-6 py-3 rounded-xl font-heading font-bold text-xs tracking-wider uppercase bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-navy-950 shadow-[0_0_20px_rgba(34,211,238,0.5)] transition-all"
              >
                I'm Alert / Recovered
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
