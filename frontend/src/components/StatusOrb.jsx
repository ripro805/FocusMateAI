/**
 * FocusMate AI - StatusOrb Component (Module 2 Updated)
 * Large futuristic animated core representing the student's cognitive attention state.
 * 
 * - Green Pulsing: Focused & Attentive
 * - Amber Flickering: Distracted (Head turned or looking away)
 * - Red Rapid Pulse: Drowsiness Alert (Eyes closed)
 * - Grey Breathing: Standby / Idle
 * 
 * Module 2 Enhancements:
 * - Subtitle displaying primary reason string (Bilingual / English)
 * - Outer concentric fatigue level halo ring (Fatigue Level 0 to 3)
 */

import React from 'react';
import { motion } from 'framer-motion';
import { ATTENTION_STATES, STATE_CONFIG } from '../lib/constants';
import { useI18n } from '../i18n/I18nContext';

// Friendly labels for primary reasons
const REASON_LABELS = {
  eyes_closed: { en: 'Eyes Closed', bn: 'চোখ বন্ধ' },
  microsleep: { en: 'Microsleep Detected (>1s)', bn: 'মাইক্রোস্লিপ শনাক্ত (>১ সে.)' },
  nodding_off: { en: 'Nodding Off', bn: 'মাথা ঝুঁকে পড়া' },
  yawning: { en: 'Frequent Yawning', bn: 'ঘন ঘন হাই তোলা' },
  perclos_high: { en: 'High Fatigue / PERCLOS', bn: 'ক্লান্তি ঝুঁকি' },
  head_turned: { en: 'Head Turned Away', bn: 'মাথা অন্যদিকে ঘোরানো' },
  gaze_away: { en: 'Looking Away from Screen', bn: 'স্ক্রিন থেকে দূরে তাকানো' },
  no_face: { en: 'Face Not in Frame', bn: 'ক্যামেরার সামনে মুখ নেই' },
};

export function StatusOrb({
  state = ATTENTION_STATES.IDLE,
  isActive = false,
  reason = null,
  reasons = [],
  fatigueLevel = 0,
}) {
  const { locale } = useI18n();
  const isBn = locale === 'bn';
  const effectiveState = isActive ? state : ATTENTION_STATES.IDLE;
  const config = STATE_CONFIG[effectiveState] || STATE_CONFIG[ATTENTION_STATES.IDLE];

  // Resolve primary reason display text
  const primaryKey = reason || (reasons && reasons.length > 0 ? reasons[0] : null);
  const reasonEntry = primaryKey ? REASON_LABELS[primaryKey] : null;
  const reasonText = reasonEntry ? (isBn ? reasonEntry.bn : reasonEntry.en) : primaryKey;

  // Animation variants per attention state
  const orbVariants = {
    [ATTENTION_STATES.IDLE]: {
      scale: [1, 1.03, 1],
      opacity: [0.75, 0.9, 0.75],
      transition: {
        duration: 3.5,
        repeat: Infinity,
        ease: 'easeInOut',
      },
    },
    [ATTENTION_STATES.FOCUSED]: {
      scale: [1, 1.08, 1],
      boxShadow: [
        '0 0 30px rgba(52, 211, 153, 0.45)',
        '0 0 65px rgba(52, 211, 153, 0.85)',
        '0 0 30px rgba(52, 211, 153, 0.45)',
      ],
      transition: {
        duration: 2.2,
        repeat: Infinity,
        ease: 'easeInOut',
      },
    },
    [ATTENTION_STATES.DISTRACTED]: {
      scale: [1, 1.06, 0.97, 1.03, 1],
      opacity: [1, 0.85, 1, 0.9, 1],
      boxShadow: [
        '0 0 35px rgba(251, 191, 36, 0.5)',
        '0 0 60px rgba(251, 191, 36, 0.85)',
        '0 0 35px rgba(251, 191, 36, 0.5)',
      ],
      transition: {
        duration: 1.2,
        repeat: Infinity,
        ease: 'easeInOut',
      },
    },
    [ATTENTION_STATES.DROWSY]: {
      scale: [0.94, 1.15, 0.94],
      boxShadow: [
        '0 0 45px rgba(244, 63, 94, 0.7)',
        '0 0 90px rgba(244, 63, 94, 1.0)',
        '0 0 45px rgba(244, 63, 94, 0.7)',
      ],
      transition: {
        duration: 0.65,
        repeat: Infinity,
        ease: 'easeInOut',
      },
    },
  };

  const orbColorGradients = {
    [ATTENTION_STATES.IDLE]: 'from-slate-600 via-slate-700 to-slate-900',
    [ATTENTION_STATES.FOCUSED]: 'from-emerald-300 via-teal-500 to-emerald-900',
    [ATTENTION_STATES.DISTRACTED]: 'from-amber-300 via-amber-500 to-yellow-900',
    [ATTENTION_STATES.DROWSY]: 'from-rose-400 via-red-600 to-rose-950',
  }[effectiveState];

  // Fatigue Halo ring styling
  const fatigueRingStyles = [
    'border-cyan-400/20', // Level 0: subtle cyan
    'border-yellow-400/50 shadow-[0_0_15px_rgba(250,204,21,0.3)]', // Level 1
    'border-amber-500/70 shadow-[0_0_20px_rgba(245,158,11,0.5)]', // Level 2
    'border-rose-500 shadow-[0_0_28px_rgba(244,63,94,0.7)] animate-pulse', // Level 3
  ][Math.min(3, Math.max(0, fatigueLevel))];

  return (
    <div className="flex flex-col items-center justify-center p-6 cyber-glass rounded-2xl border border-cyan-500/20 relative overflow-hidden">
      {/* Background radial flare */}
      <div
        className="absolute w-64 h-64 rounded-full blur-[80px] pointer-events-none transition-colors duration-700 opacity-30"
        style={{ backgroundColor: config.color }}
      />

      {/* Main Orb Container */}
      <div className="relative w-44 h-44 flex items-center justify-center my-3">
        {/* Module 2: Outer Fatigue Halo Ring */}
        {isActive && fatigueLevel > 0 && (
          <motion.div
            animate={{ scale: [1, 1.05, 1], opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 2, repeat: Infinity }}
            className={`absolute -inset-2 rounded-full border-2 border-dashed ${fatigueRingStyles} pointer-events-none`}
          />
        )}

        {/* Outer Tech Ring with Rotating Dashes */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 25, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-0 rounded-full border border-dashed border-cyan-400/30"
        />

        {/* Secondary Concentric Halo Ring */}
        <motion.div
          animate={{ rotate: -360 }}
          transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-3 rounded-full border border-dotted border-violet-400/25"
        />

        {/* Core Glowing Orb */}
        <motion.div
          key={effectiveState}
          variants={orbVariants}
          animate={effectiveState}
          className={`w-28 h-28 rounded-full bg-gradient-to-br ${orbColorGradients} relative flex items-center justify-center cursor-default`}
        >
          {/* Internal Specular Core Flare */}
          <div className="w-10 h-10 rounded-full bg-white/40 blur-sm absolute top-3 left-4" />
          <div className="w-4 h-4 rounded-full bg-white/70 absolute top-4 left-5" />

          {/* Central Pulse Icon / Glyph */}
          <div className="text-white drop-shadow-md z-10">
            {effectiveState === ATTENTION_STATES.FOCUSED && (
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            )}
            {effectiveState === ATTENTION_STATES.DISTRACTED && (
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            )}
            {effectiveState === ATTENTION_STATES.DROWSY && (
              <svg className="w-9 h-9" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
            {effectiveState === ATTENTION_STATES.IDLE && (
              <svg className="w-7 h-7 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
          </div>
        </motion.div>
      </div>

      {/* State Text Readout */}
      <div className="text-center mt-2 z-10 flex flex-col items-center">
        <div
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full border mb-1.5 font-mono text-xs font-semibold tracking-wider transition-colors duration-300"
          style={{
            borderColor: config.color,
            color: config.color,
            backgroundColor: `${config.color}15`,
          }}
        >
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: config.color }} />
          {isBn
            ? effectiveState === ATTENTION_STATES.FOCUSED
              ? 'মনোযোগী'
              : effectiveState === ATTENTION_STATES.DISTRACTED
              ? 'অন্যমনস্ক'
              : effectiveState === ATTENTION_STATES.DROWSY
              ? 'তন্দ্রাচ্ছন্ন'
              : 'স্ট্যান্ডবাই'
            : config.badge}
        </div>
        <h4 className="font-heading text-lg font-bold text-white tracking-wide transition-colors duration-300">
          {isBn
            ? effectiveState === ATTENTION_STATES.FOCUSED
              ? 'মনোযোগী ও সক্রিয়'
              : effectiveState === ATTENTION_STATES.DISTRACTED
              ? 'মনোযোগ বিচ্যুতি'
              : effectiveState === ATTENTION_STATES.DROWSY
              ? 'তন্দ্রা সতর্কতা'
              : 'সেশন শুরু করতে প্রস্তুত'
            : config.label}
        </h4>

        {/* Module 2: Subtitle displaying primary reason string */}
        {isActive && reasonText ? (
          <p className="text-xs text-amber-300/90 font-medium max-w-xs mt-1 transition-colors duration-300 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/30">
            {reasonText}
          </p>
        ) : (
          <p className="text-xs text-slate-400 max-w-xs mt-1 transition-colors duration-300">
            {isBn
              ? effectiveState === ATTENTION_STATES.FOCUSED
                ? 'চমৎকার! পড়াশোনায় পূর্ণ মনোযোগ বজায় রয়েছে।'
                : effectiveState === ATTENTION_STATES.DISTRACTED
                ? 'দয়া করে স্ক্রিনে মনোযোগ ফিরিয়ে আনুন।'
                : effectiveState === ATTENTION_STATES.DROWSY
                ? 'ক্লান্তি শনাক্ত হয়েছে; প্রয়োজনে ছোট বিরতি নিন।'
                : 'ফোকাস ট্র্যাকিং শুরু করতে "সেশন শুরু করুন"-এ ক্লিক করুন।'
              : config.description}
          </p>
        )}
      </div>
    </div>
  );
}
