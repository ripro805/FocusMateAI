/**
 * FocusMate AI - Pomodoro Control Panel
 * Compact glass UI for switching modes, picking presets, monitoring progress ring,
 * and handling run lifecycle.
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { POMODORO_PRESETS } from '../../lib/pomodoro/presets.js';
import { useI18n } from '../../i18n/I18nContext.jsx';

export default function PomodoroPanel({
  pomodoroState,
  isCameraActive,
  onStartPomodoro,
  onStopPomodoro,
  onEndEarly,
  onSkipBreak,
  onExtendBreak,
  onDismissSmartBreak,
}) {
  const { locale } = useI18n();
  const isBn = locale === 'bn';
  const {
    mode,
    setMode,
    presetKey,
    setPresetKey,
    isIdle,
    isFocus,
    isBreak,
    isShortBreak,
    isLongBreak,
    blockIndex,
    completedBlocksCount,
    remainingSeconds,
    progress,
    breakExtensionsCount,
    smartBreakSuggested,
    smartBreakReason,
    config,
  } = pomodoroState;

  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  const timeFormatted = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

  const totalBlocks = config ? config.blocksBeforeLongBreak : 4;
  const currentBlockMod = ((blockIndex - 1) % totalBlocks) + 1;

  // SVG circle calculations
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (circumference * (progress || 0));

  return (
    <div className="cyber-glass rounded-2xl border border-cyan-500/25 p-4 sm:p-5 flex flex-col gap-4 shadow-xl">
      {/* Top Bar: Mode Switcher & Presets */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-900/80 border border-slate-700/60 text-xs font-mono">
          <button
            onClick={() => setMode('pomodoro')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
              mode === 'pomodoro'
                ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 shadow-md font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            🍅 Pomodoro
          </button>
          <button
            onClick={() => setMode('free')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
              mode === 'free'
                ? 'bg-slate-700 text-cyan-300 shadow-md font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            ⏱️ Free Study
          </button>
        </div>

        {/* Preset Selector Chips (only if Pomodoro mode and idle) */}
        {mode === 'pomodoro' && isIdle && (
          <div className="flex items-center gap-1.5 text-xs font-mono">
            {Object.keys(POMODORO_PRESETS).map((key) => {
              const p = POMODORO_PRESETS[key];
              const isSelected = presetKey === key;
              return (
                <button
                  key={key}
                  onClick={() => setPresetKey(key)}
                  className={`px-2.5 py-1 rounded-lg border transition-all ${
                    isSelected
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-300 font-bold'
                      : 'border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-300'
                  }`}
                  title={`${p.nameBn}: ${p.focusMinutes}m focus / ${p.shortBreakMinutes}m break`}
                >
                  {p.nameEn}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Smart Break Suggestion Alert */}
      <AnimatePresence>
        {smartBreakSuggested && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-3.5 rounded-xl bg-amber-950/70 border border-amber-500/40 text-amber-200 text-xs flex items-center justify-between gap-3 font-mono"
          >
            <div className="flex items-center gap-2">
              <span className="text-base">⚠️</span>
              <span>{smartBreakReason}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={onEndEarly}
                className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 transition-colors"
              >
                বিরতি নিন
              </button>
              <button
                onClick={onDismissSmartBreak}
                className="px-2 py-1 text-slate-400 hover:text-slate-200"
              >
                পরে
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pomodoro Active / Idle Workspace */}
      {mode === 'pomodoro' && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-1">
          {/* Left: Timer Ring & Phase */}
          <div className="flex items-center gap-4">
            <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
              <svg className="w-24 h-24 transform -rotate-90">
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  className="text-slate-800"
                  strokeWidth="5"
                  stroke="currentColor"
                  fill="transparent"
                />
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  className={`${
                    isBreak
                      ? 'text-emerald-400'
                      : isFocus
                      ? 'text-cyan-400'
                      : 'text-slate-600'
                  } transition-all duration-300 ease-linear`}
                  strokeWidth="5"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="transparent"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xl font-mono font-bold text-white tracking-wider">
                  {isIdle ? `${config?.focusMinutes || 25}:00` : timeFormatted}
                </span>
                <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider">
                  {isIdle ? 'Ready' : isFocus ? 'Focus' : 'Break'}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold ${
                    isFocus
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                      : isBreak
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {isIdle
                    ? '💤 STANDBY'
                    : isFocus
                    ? `🎯 FOCUS BLOCK ${blockIndex}`
                    : isLongBreak
                    ? '🌴 LONG BREAK'
                    : '☕ SHORT BREAK'}
                </span>
              </div>

              {/* Block Dots */}
              <div className="flex items-center gap-1.5 mt-0.5">
                {Array.from({ length: totalBlocks }).map((_, idx) => {
                  const isDone = idx + 1 < currentBlockMod || completedBlocksCount >= (idx + 1);
                  const isCurrent = idx + 1 === currentBlockMod && !isIdle;
                  return (
                    <span
                      key={idx}
                      className={`w-2.5 h-2.5 rounded-full transition-all ${
                        isCurrent
                          ? 'bg-cyan-400 ring-2 ring-cyan-400/50 animate-pulse'
                          : isDone
                          ? 'bg-teal-500'
                          : 'bg-slate-700'
                      }`}
                      title={`Block ${idx + 1}`}
                    />
                  );
                })}
                <span className="text-[11px] font-mono text-slate-400 ml-1">
                  ({currentBlockMod}/{totalBlocks})
                </span>
              </div>

              <div className="text-[11px] font-mono text-slate-400">
                {completedBlocksCount} block{completedBlocksCount !== 1 ? 's' : ''} completed today
              </div>
            </div>
          </div>

          {/* Right: Controls */}
          <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end">
            {isIdle && (
              <button
                onClick={onStartPomodoro}
                className="flex-1 sm:flex-none px-6 py-2.5 rounded-xl text-xs font-mono font-bold bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 hover:brightness-110 shadow-lg shadow-cyan-500/25 transition-all"
              >
                {isBn ? 'পমোডোরো শুরু করুন' : 'Start Pomodoro'} &rarr;
              </button>
            )}

            {isFocus && (
              <>
                <button
                  onClick={onEndEarly}
                  className="px-3.5 py-2 rounded-xl text-xs font-mono border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors"
                  title="Complete block early and transition to break"
                >
                  {isBn ? 'বিরতিতে যান' : 'Take Break'}
                </button>
                <button
                  onClick={onStopPomodoro}
                  className="px-3.5 py-2 rounded-xl text-xs font-mono border border-rose-500/40 text-rose-300 hover:bg-rose-500/10 transition-colors"
                  title="Stop Pomodoro run"
                >
                  {isBn ? 'থামুন' : 'Stop'}
                </button>
              </>
            )}

            {isBreak && (
              <>
                <button
                  onClick={onExtendBreak}
                  disabled={breakExtensionsCount >= 2}
                  className="px-3 py-2 rounded-xl text-xs font-mono border border-teal-500/40 text-teal-300 hover:bg-teal-500/10 disabled:opacity-40 transition-colors"
                >
                  {isBn ? `+২ মিনিট (${breakExtensionsCount}/২)` : `+2m (${breakExtensionsCount}/2)`}
                </button>
                <button
                  onClick={onSkipBreak}
                  className="px-4 py-2 rounded-xl text-xs font-mono font-bold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors"
                >
                  {isBn ? 'বিরতি শেষ' : 'End Break'} &rarr;
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Free Mode Info Notice */}
      {mode === 'free' && (
        <div className="text-xs font-mono text-slate-400 flex items-center justify-between">
          <span>
            {isBn
              ? 'মুক্ত স্টাডি মোড সক্রিয়: আপনি নিজের সুবিধামত সেশন রেকর্ড করতে পারবেন।'
              : 'Free Study Mode active: record focus sessions at your own pace.'}
          </span>
          <span className="text-[11px] text-cyan-400 font-bold">{isBn ? 'ফ্রি টাইমার' : 'Free Timer'}</span>
        </div>
      )}
    </div>
  );
}
