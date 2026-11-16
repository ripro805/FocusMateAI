/**
 * FocusMate AI - FatigueMeter Component (Module 2)
 * Neon visual gauge for PERCLOS (Percentage of Eye Closure over 60s),
 * blink rate, average blink duration, and microsleep alerts.
 */

import React from 'react';
import { motion } from 'framer-motion';
import { PERCLOS_THRESHOLDS } from '../lib/constants';

export function FatigueMeter({
  perclos = 0,
  blinkRate = 0,
  avgBlinkDurationMs = 0,
  microsleepDetected = false,
  className = '',
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(perclos * 10) / 10));

  // Determine level color and label based on PERCLOS thresholds
  let levelColor = '#10b981'; // emerald (<15% Alert)
  let levelLabel = 'ALERT';
  let levelBadgeBg = 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300';
  let barGradient = 'from-emerald-500 to-cyan-400';

  if (clamped >= PERCLOS_THRESHOLDS.DROWSY_RISK) {
    levelColor = '#f43f5e'; // rose (>30% Drowsy Risk)
    levelLabel = 'DROWSY RISK';
    levelBadgeBg = 'bg-rose-500/20 border-rose-500/50 text-rose-300';
    barGradient = 'from-amber-500 to-rose-600';
  } else if (clamped >= PERCLOS_THRESHOLDS.TIRED) {
    levelColor = '#f59e0b'; // amber (15-30% Tired)
    levelLabel = 'TIRED';
    levelBadgeBg = 'bg-amber-500/20 border-amber-500/50 text-amber-300';
    barGradient = 'from-cyan-400 to-amber-500';
  }

  return (
    <div className={`p-4 rounded-xl cyber-glass border border-cyan-500/20 flex flex-col gap-3 relative overflow-hidden ${className}`}>
      {/* Background radial flare */}
      <div
        className="absolute -right-10 -bottom-10 w-32 h-32 rounded-full blur-[60px] pointer-events-none opacity-20 transition-colors duration-500"
        style={{ backgroundColor: levelColor }}
      />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full animate-ping" style={{ backgroundColor: levelColor }} />
          <span className="text-xs font-mono font-medium tracking-wider text-slate-300 uppercase">
            Fatigue Monitor (PERCLOS 60s)
          </span>
        </div>
        <div className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-wider border ${levelBadgeBg}`}>
          {levelLabel}
        </div>
      </div>

      {/* Main PERCLOS Progress Meter */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between">
          <div className="flex items-baseline gap-1.5">
            <span
              className="font-heading text-3xl font-extrabold tracking-tight transition-colors duration-300"
              style={{ color: levelColor }}
            >
              {clamped.toFixed(1)}%
            </span>
            <span className="text-xs font-mono text-slate-400">Eye Closure</span>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Alert &lt; 15% | Tired 15-30% | Risk &gt; 30%
          </span>
        </div>

        {/* Multi-segment neon progress track */}
        <div className="relative w-full h-3 rounded-full bg-slate-900 border border-slate-700/60 p-0.5 overflow-hidden">
          {/* Active bar */}
          <motion.div
            initial={false}
            animate={{ width: `${Math.min(100, clamped)}%` }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            className={`h-full rounded-full bg-gradient-to-r ${barGradient}`}
            style={{ boxShadow: `0 0 12px ${levelColor}` }}
          />

          {/* Threshold markers */}
          <div
            className="absolute top-0 bottom-0 w-[1.5px] bg-amber-400/70 pointer-events-none"
            style={{ left: `${PERCLOS_THRESHOLDS.TIRED}%` }}
            title="Tired Threshold (15%)"
          />
          <div
            className="absolute top-0 bottom-0 w-[1.5px] bg-rose-500 pointer-events-none"
            style={{ left: `${PERCLOS_THRESHOLDS.DROWSY_RISK}%` }}
            title="Drowsy Risk Threshold (30%)"
          />
        </div>
      </div>

      {/* Sub-metrics: Blink Rate & Avg Blink Duration & Microsleep Warning */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-cyan-500/10 text-xs font-mono">
        {/* Blink Rate */}
        <div className="flex flex-col">
          <span className="text-slate-400 text-[10px] uppercase">Blink Rate</span>
          <span className="text-slate-200 font-bold text-sm">
            {blinkRate} <span className="text-[10px] text-slate-400 font-normal">/ min</span>
          </span>
        </div>

        {/* Avg Blink Duration */}
        <div className="flex flex-col">
          <span className="text-slate-400 text-[10px] uppercase">Avg Duration</span>
          <span className={`font-bold text-sm ${avgBlinkDurationMs > 350 ? 'text-amber-400' : 'text-slate-200'}`}>
            {Math.round(avgBlinkDurationMs)} <span className="text-[10px] text-slate-400 font-normal">ms</span>
          </span>
        </div>

        {/* Microsleep Indicator */}
        <div className="col-span-2 sm:col-span-1 flex flex-col justify-center">
          {microsleepDetected ? (
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ repeat: Infinity, duration: 1 }}
              className="px-2 py-1 rounded bg-rose-950/80 border border-rose-500 text-rose-300 text-[10px] font-bold uppercase flex items-center justify-center gap-1 shadow-[0_0_10px_rgba(244,63,94,0.5)]"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />
              MICROSLEEP DETECTED
            </motion.div>
          ) : (
            <span className="text-slate-500 text-[10px] flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/50" />
              Microsleep Clear (&lt;1s)
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
