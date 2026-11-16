/**
 * FocusMate AI - ControlBar Component
 * Primary session management control deck:
 * - Start / Stop Study Session button
 * - Privacy Mode Toggle
 * - Sound Alerts Toggle (Module 1 UI placeholder for Module 2 audio cues)
 * - Reset Statistics
 */

import React from 'react';
import { motion } from 'framer-motion';

export function ControlBar({
  isActive,
  onStart,
  onStop,
  privacyMode,
  onTogglePrivacy,
  soundEnabled,
  onToggleSound,
  onReset,
  isLoadingModel,
}) {
  return (
    <div className="w-full cyber-glass rounded-2xl p-4 border border-cyan-500/25 flex flex-wrap items-center justify-between gap-4 shadow-xl shadow-cyan-950/30">
      {/* Left Action: Start / Stop Big Button */}
      <div className="flex items-center gap-3">
        {!isActive ? (
          <button
            onClick={onStart}
            className="px-6 py-3 rounded-xl font-heading font-bold text-sm tracking-wider uppercase flex items-center gap-2.5 bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-navy-950 shadow-[0_0_20px_rgba(34,211,238,0.5)] hover:shadow-[0_0_28px_rgba(52,211,153,0.7)] active:scale-[0.98] transition-all duration-300"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
            </svg>
            <span>Start Session</span>
          </button>
        ) : (
          <button
            onClick={onStop}
            className="px-6 py-3 rounded-xl font-heading font-bold text-sm tracking-wider uppercase flex items-center gap-2.5 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white shadow-[0_0_22px_rgba(244,63,94,0.6)] hover:shadow-[0_0_30px_rgba(244,63,94,0.8)] active:scale-[0.98] transition-all duration-300"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
            </svg>
            <span>End Session</span>
          </button>
        )}

        {/* Reset stats button */}
        <button
          onClick={onReset}
          title="Reset current session statistics"
          className="p-3 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 hover:border-slate-600 text-slate-300 hover:text-white transition-all duration-200"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>

      {/* Right Controls: Mode Toggles */}
      <div className="flex items-center gap-4">
        {/* Privacy Mode Toggle */}
        <button
          onClick={onTogglePrivacy}
          className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-mono font-medium border transition-all duration-200 ${
            privacyMode
              ? 'bg-violet-950/60 border-violet-500 text-violet-300 shadow-[0_0_15px_rgba(139,92,246,0.4)]'
              : 'bg-navy-900/60 border-slate-700 hover:border-slate-600 text-slate-300'
          }`}
        >
          <div className={`w-2 h-2 rounded-full ${privacyMode ? 'bg-violet-400 animate-pulse' : 'bg-slate-500'}`} />
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            {privacyMode ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0zM2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            )}
          </svg>
          <span>Privacy Mode: {privacyMode ? 'ON' : 'OFF'}</span>
        </button>

        {/* Sound Toggle (Module 1 UI placeholder for Module 2 audio cues) */}
        <button
          onClick={onToggleSound}
          className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-mono font-medium border transition-all duration-200 ${
            soundEnabled
              ? 'bg-cyan-950/60 border-cyan-500 text-cyan-300 shadow-[0_0_15px_rgba(34,211,238,0.3)]'
              : 'bg-navy-900/60 border-slate-700 hover:border-slate-600 text-slate-300'
          }`}
          title="Sound alerts will play audio cues in Module 2"
        >
          <div className={`w-2 h-2 rounded-full ${soundEnabled ? 'bg-cyan-400 animate-pulse' : 'bg-slate-500'}`} />
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            {soundEnabled ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15zM17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
            )}
          </svg>
          <span>Sound Alerts: {soundEnabled ? 'ON' : 'MUTE'}</span>
        </button>
      </div>
    </div>
  );
}
