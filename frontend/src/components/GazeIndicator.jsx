/**
 * FocusMate AI - GazeIndicator Component (Module 2)
 * Radar / Crosshair visualization of iris-derived gaze coordinates.
 * Displays real-time estimated screen fixations and off-screen look-away states.
 */

import React from 'react';
import { motion } from 'framer-motion';

export function GazeIndicator({
  horizontal = 0.5,
  vertical = 0.5,
  isLookingAtScreen = true,
  isDistracted = false,
  screenBounds = null,
  className = '',
}) {
  // Clamp coordinates to [0, 1] for relative placement inside the crosshair box
  const clampH = Math.max(0.05, Math.min(0.95, horizontal));
  const clampV = Math.max(0.05, Math.min(0.95, vertical));

  // Percentage positions
  const leftPct = `${clampH * 100}%`;
  const topPct = `${clampV * 100}%`;

  return (
    <div className={`p-3 rounded-xl cyber-glass border border-cyan-500/20 flex flex-col gap-2 relative ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between text-xs font-mono">
        <span className="text-slate-400 uppercase text-[11px] font-semibold flex items-center gap-1.5">
          <svg className="w-3.5 h-3.5 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <circle cx="12" cy="12" r="3" strokeWidth={2} />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12h3m12 0h3M12 3v3m0 12v3" />
          </svg>
          Gaze Radar
        </span>
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
            !isLookingAtScreen || isDistracted
              ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
              : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
          }`}
        >
          {!isLookingAtScreen ? 'OFF-SCREEN' : isDistracted ? 'AWAY' : 'ON-SCREEN'}
        </span>
      </div>

      {/* Crosshair Viewport */}
      <div className="relative w-full aspect-[4/3] rounded-lg bg-slate-950/90 border border-cyan-500/30 overflow-hidden flex items-center justify-center">
        {/* Subtle grid lines */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#0e2238_1px,transparent_1px),linear-gradient(to_bottom,#0e2238_1px,transparent_1px)] bg-[size:16px_16px] opacity-40" />

        {/* Center Target Box (Calibrated Safe Zone) */}
        <div className="absolute inset-[22%] border border-cyan-400/30 rounded bg-cyan-500/[0.03] pointer-events-none">
          <span className="absolute top-1 left-1.5 text-[8px] font-mono text-cyan-400/50">ZONE</span>
        </div>

        {/* Crosshair Axis Lines */}
        <div className="absolute top-0 bottom-0 left-1/2 w-[1px] bg-cyan-500/20 pointer-events-none" />
        <div className="absolute left-0 right-0 top-1/2 h-[1px] bg-cyan-500/20 pointer-events-none" />

        {/* Moving Gaze Dot */}
        <motion.div
          animate={{
            left: leftPct,
            top: topPct,
          }}
          transition={{ type: 'spring', damping: 25, stiffness: 300, mass: 0.5 }}
          className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        >
          {/* Outer glow ring */}
          <div
            className={`w-6 h-6 rounded-full -translate-x-1/2 -translate-y-1/2 absolute left-1/2 top-1/2 transition-colors duration-200 ${
              !isLookingAtScreen || isDistracted
                ? 'bg-amber-400/30 animate-ping'
                : 'bg-cyan-400/25'
            }`}
          />
          {/* Center laser dot */}
          <div
            className={`w-3 h-3 rounded-full border border-white shadow-lg transition-colors duration-200 ${
              !isLookingAtScreen || isDistracted
                ? 'bg-amber-400 shadow-[0_0_10px_#fbbf24]'
                : 'bg-cyan-400 shadow-[0_0_10px_#22d3ee]'
            }`}
          />
        </motion.div>
      </div>

      {/* Coordinates readout */}
      <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 px-1">
        <span>H: <strong className="text-slate-200">{horizontal.toFixed(2)}</strong></span>
        <span>V: <strong className="text-slate-200">{vertical.toFixed(2)}</strong></span>
        <span>{isLookingAtScreen ? 'Focused' : 'Looking Off'}</span>
      </div>
    </div>
  );
}
