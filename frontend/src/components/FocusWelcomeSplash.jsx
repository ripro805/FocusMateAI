import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useI18n } from '../i18n/I18nContext';
import { FocusMateLogo } from './FocusMateLogo';

const INTRO_SESSION_KEY = 'focusmate_welcome_intro_seen_v1';

export default function FocusWelcomeSplash({ forceShow = false, onComplete }) {
  const { locale } = useI18n();
  const isBn = locale === 'bn';

  const [visible, setVisible] = useState(() => {
    if (forceShow) return true;
    try {
      return !sessionStorage.getItem(INTRO_SESSION_KEY);
    } catch {
      return true;
    }
  });
  const [progress, setProgress] = useState(0);
  const [cursorOffset, setCursorOffset] = useState({ x: 0, y: 0 });

  const dismiss = useCallback(() => {
    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setVisible(false);
    if (onComplete) onComplete();
  }, [onComplete]);

  useEffect(() => {
    if (!visible) return;

    const start = performance.now();
    const durationMs = 2200;
    let rafId;

    const tick = (now) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
      setProgress(pct);
      if (pct < 100) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);

    const doneTimer = setTimeout(() => {
      dismiss();
    }, durationMs + 450);

    const handleKey = (e) => {
      if (e.key === 'Escape') dismiss();
    };
    window.addEventListener('keydown', handleKey);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(doneTimer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [visible, dismiss]);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 24;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 24;
    setCursorOffset({ x, y });
  };

  const isLocked = progress >= 85;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="focusmate-hud-splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.45, ease: 'easeInOut' }}
          onMouseMove={handleMouseMove}
          className="fixed inset-0 z-[100] bg-[#05060f] text-slate-100 flex flex-col justify-between p-4 sm:p-8 overflow-hidden select-none"
        >
          {/* Subtle Dot-Matrix Grid & Radial Cyan/Indigo Glow */}
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage: 'radial-gradient(rgba(34, 211, 238, 0.28) 1px, transparent 1px)',
              backgroundSize: '26px 26px',
            }}
          />
          <div
            className="pointer-events-none absolute top-1/2 left-1/2 w-[560px] h-[560px] rounded-full bg-gradient-to-tr from-cyan-500/20 via-sky-500/10 to-indigo-600/20 blur-[120px] transition-transform duration-200"
            style={{ transform: `translate(calc(-50% + ${cursorOffset.x}px), calc(-50% + ${cursorOffset.y}px))` }}
          />

          {/* Viewfinder HUD Outer Frame + Corner Brackets */}
          <div className="pointer-events-none absolute inset-3 sm:inset-6 border border-cyan-500/15 rounded-xl">
            <span className="absolute -top-px -left-px w-6 h-6 border-t-2 border-l-2 border-cyan-400 rounded-tl-md" />
            <span className="absolute -top-px -right-px w-6 h-6 border-t-2 border-r-2 border-cyan-400 rounded-tr-md" />
            <span className="absolute -bottom-px -left-px w-6 h-6 border-b-2 border-l-2 border-cyan-400 rounded-bl-md" />
            <span className="absolute -bottom-px -right-px w-6 h-6 border-b-2 border-r-2 border-cyan-400 rounded-br-md" />
          </div>

          {/* Top HUD Bar */}
          <div className="relative z-10 flex items-start justify-between gap-3 px-2 sm:px-4 pt-1">
            <div className="flex items-center gap-2.5 text-[11px] font-mono text-slate-300">
              <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 font-bold">
                [ AI ]
              </span>
              <span className="hidden sm:inline tracking-wider text-slate-400">
                FOCUSMATE • ON-DEVICE VISION | 100% PRIVATE
              </span>
            </div>

            <div className="flex flex-col items-end gap-1.5">
              <button
                type="button"
                onClick={dismiss}
                className="px-3 py-1 rounded-full bg-slate-900/90 border border-slate-700 hover:border-cyan-400 text-[11px] font-mono text-slate-300 hover:text-cyan-300 transition hover:scale-105"
              >
                {isBn ? 'স্কিপ [ESC]' : 'Skip Intro [ESC]'}
              </button>
              <div className="flex items-center gap-1.5 text-[10px] font-mono">
                <span className={`w-1.5 h-1.5 rounded-full ${isLocked ? 'bg-emerald-400' : 'bg-cyan-400 animate-ping'}`} />
                <span className={isLocked ? 'text-emerald-400 font-bold' : 'text-cyan-300'}>
                  {isLocked ? 'FOCUS-LOCKED' : 'CALIBRATING'}
                </span>
                <span className="text-slate-500">• 0 BYTES SENT</span>
              </div>
            </div>
          </div>

          {/* Centerpiece: Focus Iris + Aperture Blades + Brand Reveal */}
          <div className="relative z-10 flex flex-col items-center justify-center my-auto text-center">
            <div
              onClick={dismiss}
              title={isBn ? 'প্রবেশ করতে ক্লিক করুন' : 'Click to enter'}
              className="relative flex items-center justify-center w-56 h-56 sm:w-64 sm:h-64 cursor-pointer group"
              style={{ transform: `translate(${cursorOffset.x * 0.3}px, ${cursorOffset.y * 0.3}px)` }}
            >
              {/* Outer Rotating Degree Ring */}
              <motion.svg
                viewBox="0 0 220 220"
                className="absolute inset-0 w-full h-full"
                animate={{ rotate: 360 }}
                transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
              >
                <circle
                  cx="110"
                  cy="110"
                  r="102"
                  fill="none"
                  stroke="rgba(34,211,238,0.28)"
                  strokeWidth="1.2"
                  strokeDasharray="3 7"
                />
                <circle
                  cx="110"
                  cy="110"
                  r="88"
                  fill="none"
                  stroke="rgba(129,140,248,0.3)"
                  strokeWidth="1"
                  strokeDasharray="16 10"
                />
              </motion.svg>

              {/* Geometric Aperture Blades */}
              <motion.svg
                viewBox="0 0 200 200"
                className="absolute inset-4 w-[calc(100%-2rem)] h-[calc(100%-2rem)] opacity-75"
                animate={{ rotate: isLocked ? 0 : -45, scale: isLocked ? 0.96 : 1.04 }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
              >
                {[0, 60, 120, 180, 240, 300].map((deg) => (
                  <polygon
                    key={deg}
                    points="100,14 148,54 118,86"
                    fill="rgba(34,211,238,0.08)"
                    stroke="rgba(56,189,248,0.35)"
                    strokeWidth="1"
                    transform={`rotate(${deg} 100 100)`}
                  />
                ))}
              </motion.svg>

              {/* Center Logo + Lock Dot */}
              <div className="relative z-10 flex flex-col items-center">
                <FocusMateLogo size="xl" showWordmark={false} animated />
                <span
                  className={`mt-2 w-2 h-2 rounded-full transition-colors ${
                    isLocked ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]' : 'bg-cyan-400 animate-pulse'
                  }`}
                />
              </div>
            </div>

            {/* Bottom-Center Branding & Progress */}
            <div className="mt-4 space-y-2.5 max-w-md w-full px-4">
              <div className="inline-block px-3 py-0.5 rounded-full bg-cyan-950/60 border border-cyan-500/30 text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-300">
                {isBn ? 'গভীর মনোযোগের বিজ্ঞান' : 'THE ART OF DEEP FOCUS'}
              </div>

              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                {isBn ? (
                  <>
                    <span className="bg-gradient-to-r from-cyan-400 to-indigo-400 bg-clip-text text-transparent">
                      FocusMate AI
                    </span>
                    -তে স্বাগতম
                  </>
                ) : (
                  <>
                    Welcome to{' '}
                    <span className="bg-gradient-to-r from-cyan-400 to-indigo-400 bg-clip-text text-transparent">
                      FocusMate AI
                    </span>
                  </>
                )}
              </h1>

              <p className="text-xs sm:text-sm text-slate-400">
                {isBn
                  ? 'মনোযোগ ধরে রাখুন, সজাগ থাকুন — শতভাগ অন-ডিভাইস গোপনীয়তা।'
                  : 'Stay focused. Stay awake. Zero video uploads.'}
              </p>

              {/* Monospace Progress Readout + Thin Gradient Bar */}
              <div className="pt-2 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className={isLocked ? 'text-emerald-400' : 'text-cyan-300'}>
                    {isLocked
                      ? isBn
                        ? '• ফোকাস লকড • প্রস্তুত'
                        : '• FOCUS LOCKED • READY'
                      : isBn
                      ? '• সিস্টেম প্রস্তুত হচ্ছে...'
                      : '• INITIALIZING FOCUS HUD...'}
                  </span>
                  <span className="text-slate-300 font-bold">{progress}%</span>
                </div>
                <div className="w-full h-[3px] rounded-full bg-slate-800/90 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 via-sky-300 to-emerald-400 transition-all duration-75"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Bottom HUD Telemetry Bar */}
          <div className="relative z-10 flex items-end justify-between gap-4 px-2 sm:px-4 pb-1 text-[10px] font-mono">
            <div className="flex items-center gap-4 sm:gap-6 text-slate-400">
              <div>
                <div className="text-slate-500">ENGINE</div>
                <div className="text-white font-semibold">MediaPipe WASM</div>
              </div>
              <div>
                <div className="text-slate-500">POMODORO</div>
                <div className="text-cyan-300 font-semibold">25:00 READY</div>
              </div>
              <div className="hidden sm:block">
                <div className="text-slate-500">PRIVACY</div>
                <div className="text-emerald-400 font-semibold">LOCAL ONLY</div>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="hidden sm:inline text-slate-500">BUFFER: [ON-DEVICE]</span>
              <span className="px-2 py-0.5 rounded border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 font-bold">
                SYS 100%
              </span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
