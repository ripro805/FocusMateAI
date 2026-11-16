/**
 * FocusMate AI - CalibrationWizard Component
 * Full-screen guided calibration wizard with animated SVG countdown rings,
 * bilingual Bengali/English instructions, pre-calibration tips, and validation feedback.
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CALIBRATION_STEPS } from '../lib/constants.js';

const I18N = {
  bn: {
    title: 'ব্যক্তিগত বেসলাইন ক্যালিব্রেশন',
    subtitle: 'সঠিক ও নিখুঁত অ্যালার্ট পেতে আপনার স্বাভাবিক বসার ভঙ্গি ও চোখ ক্যালিব্রেট করুন',
    tipsTitle: 'ক্যালিব্রেশন শুরুর আগে জরুরি পরামর্শ:',
    tip1: 'ক্যামেরা থেকে ৫০-৮০ সেমি (হাত প্রসারিত দূরত্বে) বসুন।',
    tip2: 'ক্যামেরা চোখের লেভেলে রাখুন যাতে অতিরিক্ত ঝুঁকে থাকতে না হয়।',
    tip3: 'মুখমণ্ডল যেন পর্যাপ্ত আলোকিত থাকে এবং চশমায় আলোর প্রতিফলন না পড়ে।',
    startBtn: 'ক্যালিব্রেশন শুরু করুন',
    skipBtn: 'পরে করব (ডিফল্ট মান ব্যবহার করুন)',
    step1Title: 'ধাপ ১: স্বাভাবিক দৃষ্টি (১০ সেকেন্ড)',
    step1Desc: 'স্ক্রিনের দিকে স্বাভাবিকভাবে তাকিয়ে থাকুন। স্বাভাবিক পলক ফেলতে কোনো সমস্যা নেই।',
    step2Title: 'ধাপ ২: চোখ বন্ধ রাখুন (৪ সেকেন্ড)',
    step2Desc: 'পরবর্তী বিপ সংকেত না পাওয়া পর্যন্ত চোখ দুটো হালকাভাবে বন্ধ রাখুন।',
    step3Title: 'ধাপ ৩: স্ক্রিনের চার কোণায় তাকান (ঐচ্ছিক)',
    step3Desc: 'মাথা স্থির রেখে চোখ দিয়ে স্ক্রিনের ওপর-নিচ ও ডানে-বামে তাকান।',
    skipStep3: 'এই ধাপটি এড়িয়ে যান',
    successTitle: 'ক্যালিব্রেশন সফল হয়েছে! 🎉',
    successDesc: 'আপনার ব্যক্তিগত ফোকাস ও চোখের থ্রেশহোল্ড সংরক্ষিত হয়েছে।',
    openEAR: 'স্বাভাবিক চোখের অনুপাত (Open EAR)',
    closedEAR: 'বন্ধ চোখের অনুপাত (Closed EAR)',
    threshold: 'পার্সোনালাইজড EAR থ্রেশহোল্ড',
    neutralPosture: 'স্বাভাবিক বসার ভঙ্গি (Yaw / Pitch)',
    saveAndStart: 'সংরক্ষণ করুন ও পড়াশোনা শুরু করুন',
    retryBtn: 'আবার চেষ্টা করুন',
    useDefaults: 'ডিফল্ট মান ব্যবহার করুন',
    recalibrate: 'পুনরায় ক্যালিব্রেট করুন',
  },
  en: {
    title: 'Personal Baseline Calibration',
    subtitle: 'Calibrate your natural sitting posture and eye metrics for zero-false-alarm accuracy',
    tipsTitle: 'Pre-Calibration Guidelines:',
    tip1: 'Sit 50-80 cm away from the screen (arm’s length).',
    tip2: 'Position the webcam near eye level for optimal posture tracking.',
    tip3: 'Ensure your face is well-lit and avoid intense backlight or glasses glare.',
    startBtn: 'Begin Calibration',
    skipBtn: 'Skip for Now (Use Defaults)',
    step1Title: 'Step 1: Neutral Gaze (10s)',
    step1Desc: 'Look at the screen naturally. Blinking normally is completely fine.',
    step2Title: 'Step 2: Eyes Closed (4s)',
    step2Desc: 'Close your eyes gently until you hear the next tone.',
    step3Title: 'Step 3: Screen Sweep (Optional)',
    step3Desc: 'Keep your head still and look toward the corners of your screen.',
    skipStep3: 'Skip this step',
    successTitle: 'Calibration Complete! 🎉',
    successDesc: 'Your personal physiological thresholds have been computed and saved.',
    openEAR: 'Natural Open Eye Ratio',
    closedEAR: 'Closed Eye Ratio',
    threshold: 'Calibrated EAR Threshold',
    neutralPosture: 'Neutral Posture Offset',
    saveAndStart: 'Save & Start Studying',
    retryBtn: 'Retry Calibration',
    useDefaults: 'Use Default Thresholds',
    recalibrate: 'Recalibrate',
  },
};

export function CalibrationWizard({
  isOpen,
  currentStep,
  countdown,
  profile,
  error,
  onStartStep,
  onSkip,
  onClose,
  onRestart,
  onFinish,
  onUseDefaults,
}) {
  const [lang, setLang] = useState('bn'); // 'bn' | 'en'
  const t = I18N[lang];

  if (!isOpen) return null;

  // Maximum duration for active step ring calculation
  const maxDuration = currentStep === CALIBRATION_STEPS.NEUTRAL ? 10 : currentStep === CALIBRATION_STEPS.CLOSED ? 4 : 12;
  const progressPercent = Math.max(0, Math.min(100, ((maxDuration - countdown) / maxDuration) * 100));

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/90 backdrop-blur-xl">
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 15 }}
          className="w-full max-w-xl cyber-glass border border-cyan-500/35 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-cyan-950/60 relative overflow-hidden"
        >
          {/* Top Bar: Language Toggle & Close */}
          <div className="flex items-center justify-between mb-4 border-b border-cyan-500/15 pb-3">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              <span className="text-xs font-mono tracking-wider text-cyan-300 font-semibold uppercase">
                CALIBRATION SUITE
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setLang((prev) => (prev === 'bn' ? 'en' : 'bn'))}
                className="px-2.5 py-1 rounded-lg bg-navy-900 border border-slate-700 text-xs font-mono text-slate-300 hover:text-white"
              >
                {lang === 'bn' ? 'English' : 'বাংলা'}
              </button>
              <button
                onClick={onClose}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* 1. Pre-Tips Screen */}
          {currentStep === CALIBRATION_STEPS.PRE_TIPS && (
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mb-4 shadow-[0_0_25px_rgba(34,211,238,0.3)]">
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>

              <h3 className="font-heading text-xl font-bold text-white mb-1.5">{t.title}</h3>
              <p className="text-xs text-slate-300 max-w-md mb-6">{t.subtitle}</p>

              {/* Tips Checklist */}
              <div className="w-full bg-navy-900/80 rounded-2xl p-4 border border-cyan-500/20 text-left mb-6 space-y-2.5">
                <span className="text-[11px] font-mono text-cyan-400 font-semibold uppercase tracking-wider block">
                  {t.tipsTitle}
                </span>
                <div className="flex items-start gap-3 text-xs text-slate-200">
                  <span className="text-cyan-400 font-bold">1.</span>
                  <span>{t.tip1}</span>
                </div>
                <div className="flex items-start gap-3 text-xs text-slate-200">
                  <span className="text-cyan-400 font-bold">2.</span>
                  <span>{t.tip2}</span>
                </div>
                <div className="flex items-start gap-3 text-xs text-slate-200">
                  <span className="text-cyan-400 font-bold">3.</span>
                  <span>{t.tip3}</span>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full">
                <button
                  onClick={onSkip}
                  className="flex-1 py-3 rounded-xl border border-slate-700 hover:border-slate-600 text-xs font-mono text-slate-400 hover:text-white transition-all"
                >
                  {t.skipBtn}
                </button>
                <button
                  onClick={() => onStartStep(CALIBRATION_STEPS.NEUTRAL)}
                  className="flex-1 py-3 rounded-xl font-heading font-bold text-xs tracking-wider uppercase bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-navy-950 shadow-[0_0_20px_rgba(34,211,238,0.4)] transition-all"
                >
                  {t.startBtn}
                </button>
              </div>
            </div>
          )}

          {/* 2. Step 1, 2, or 3 Countdown Animation */}
          {(currentStep === CALIBRATION_STEPS.NEUTRAL ||
            currentStep === CALIBRATION_STEPS.CLOSED ||
            currentStep === CALIBRATION_STEPS.SCREEN) && (
            <div className="flex flex-col items-center text-center py-2">
              {/* Circular Countdown Ring */}
              <div className="relative w-36 h-36 flex items-center justify-center my-4">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    stroke="rgba(34, 211, 238, 0.15)"
                    strokeWidth="6"
                    fill="none"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    stroke="#22d3ee"
                    strokeWidth="6"
                    fill="none"
                    strokeDasharray={2 * Math.PI * 42}
                    strokeDashoffset={2 * Math.PI * 42 * (1 - progressPercent / 100)}
                    strokeLinecap="round"
                    className="transition-all duration-300"
                    style={{ filter: 'drop-shadow(0 0 8px #22d3ee)' }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center font-heading text-4xl font-extrabold text-white">
                  {countdown}
                  <span className="text-[10px] font-mono tracking-widest text-cyan-300 uppercase mt-0.5">SEC</span>
                </div>
              </div>

              {/* Step Descriptions */}
              {currentStep === CALIBRATION_STEPS.NEUTRAL && (
                <>
                  <h4 className="font-heading text-lg font-bold text-white mb-1.5">{t.step1Title}</h4>
                  <p className="text-xs text-slate-300 max-w-sm mb-4">{t.step1Desc}</p>
                </>
              )}

              {currentStep === CALIBRATION_STEPS.CLOSED && (
                <>
                  <h4 className="font-heading text-lg font-bold text-amber-300 mb-1.5">{t.step2Title}</h4>
                  <p className="text-xs text-slate-300 max-w-sm mb-4">{t.step2Desc}</p>
                </>
              )}

              {currentStep === CALIBRATION_STEPS.SCREEN && (
                <>
                  <h4 className="font-heading text-lg font-bold text-cyan-300 mb-1.5">{t.step3Title}</h4>
                  <p className="text-xs text-slate-300 max-w-sm mb-4">{t.step3Desc}</p>
                  <button
                    onClick={onFinish}
                    className="px-4 py-2 rounded-xl text-xs font-mono text-slate-400 hover:text-white border border-slate-700/60"
                  >
                    {t.skipStep3}
                  </button>
                </>
              )}

              {/* Quality Error Notice */}
              {error && (
                <div className="mt-4 p-3 rounded-xl bg-rose-950/70 border border-rose-500/50 text-xs font-mono text-rose-300 text-left w-full">
                  <p className="font-bold mb-1">⚠️ {lang === 'bn' ? error.messageBn : error.messageEn}</p>
                  <button
                    onClick={onRestart}
                    className="mt-2 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition-all"
                  >
                    {t.retryBtn}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 3. Done & Summary Screen */}
          {currentStep === CALIBRATION_STEPS.DONE && profile && (
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/40 flex items-center justify-center text-emerald-400 mb-3 shadow-[0_0_25px_rgba(52,211,153,0.4)]">
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
              </div>

              <h4 className="font-heading text-xl font-bold text-white mb-1">{t.successTitle}</h4>
              <p className="text-xs text-slate-300 max-w-sm mb-5">{t.successDesc}</p>

              {/* Profile Metrics Matrix */}
              <div className="grid grid-cols-2 gap-3 w-full mb-6 font-mono text-xs">
                <div className="p-3 rounded-xl bg-navy-900 border border-cyan-500/20 text-left">
                  <span className="text-[10px] text-slate-400 block">{t.openEAR}</span>
                  <span className="font-heading text-lg font-bold text-emerald-400">{profile.openEAR?.toFixed(2)}</span>
                </div>
                <div className="p-3 rounded-xl bg-navy-900 border border-cyan-500/20 text-left">
                  <span className="text-[10px] text-slate-400 block">{t.closedEAR}</span>
                  <span className="font-heading text-lg font-bold text-rose-400">{profile.closedEAR?.toFixed(2)}</span>
                </div>
                <div className="p-3 rounded-xl bg-navy-900 border border-cyan-500/20 text-left">
                  <span className="text-[10px] text-slate-400 block">{t.threshold}</span>
                  <span className="font-heading text-lg font-bold text-cyan-300">{profile.earThreshold?.toFixed(2)}</span>
                </div>
                <div className="p-3 rounded-xl bg-navy-900 border border-cyan-500/20 text-left">
                  <span className="text-[10px] text-slate-400 block">{t.neutralPosture}</span>
                  <span className="font-heading text-sm font-bold text-slate-200">
                    {profile.neutralYaw > 0 ? `+${profile.neutralYaw}°` : `${profile.neutralYaw}°`} / {profile.neutralPitch > 0 ? `+${profile.neutralPitch}°` : `${profile.neutralPitch}°`}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full">
                <button
                  onClick={onRestart}
                  className="px-4 py-2.5 rounded-xl border border-slate-700 text-xs font-mono text-slate-400 hover:text-white"
                >
                  {t.recalibrate}
                </button>
                <button
                  onClick={onClose}
                  className="flex-1 py-3 rounded-xl font-heading font-bold text-xs tracking-wider uppercase bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-navy-950 shadow-[0_0_20px_rgba(52,211,153,0.5)] transition-all"
                >
                  {t.saveAndStart}
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
