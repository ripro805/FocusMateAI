/**
 * FocusMate AI - ControlBar Component (Module 3 Updated)
 * Primary session management control deck:
 * - Start / Stop Study Session button
 * - Subject Picker (Academic study category)
 * - Privacy Mode Toggle
 * - Reading/Writing Mode quick button
 * - Settings Gear Icon (opens Settings drawer)
 * - Recalibrate Button
 * - "Calibrate for better accuracy" hint chip if uncalibrated
 * - Reset Statistics
 */

import React from 'react';
import { Smartphone } from 'lucide-react';
import SubjectPicker from './SubjectPicker.jsx';
import { useI18n } from '../i18n/I18nContext.jsx';

export function ControlBar({
  isActive,
  onStart,
  onStop,
  activeSubject,
  onSelectSubject,
  privacyMode,
  onTogglePrivacy,
  readingMode = 'auto',
  onToggleReadingMode,
  isReadingActive = false,
  isCalibrated = false,
  onOpenCalibration,
  onOpenSettings,
  onReset,
  isLoadingModel,
  phoneEnabled = false,
  onTogglePhone = null,
  phoneAllowedMode = 'off',
  onSelectPhoneAllowedMode = null,
}) {
  const [showPhoneMenu, setShowPhoneMenu] = React.useState(false);
  const { locale } = useI18n();
  const isBn = locale === 'bn';
  return (
    <div className="w-full cyber-glass rounded-2xl p-4 border border-cyan-500/25 flex flex-wrap items-center justify-between gap-4 shadow-xl shadow-cyan-950/30">
      {/* Left Action: Start / Stop Big Button + Subject Picker + Reset */}
      <div className="flex items-center gap-3 flex-wrap">
        {!isActive ? (
          <button
            onClick={onStart}
            className="px-6 py-3 rounded-xl font-heading font-bold text-sm tracking-wider uppercase flex items-center gap-2.5 bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-navy-950 shadow-[0_0_20px_rgba(34,211,238,0.5)] hover:shadow-[0_0_28px_rgba(52,211,153,0.7)] active:scale-[0.98] transition-all duration-300"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
            </svg>
            <span>{isBn ? 'সেশন শুরু করুন' : 'Start Session'}</span>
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
            <span>{isBn ? 'সেশন শেষ করুন' : 'End Session'}</span>
          </button>
        )}

        {/* Subject Picker */}
        <SubjectPicker
          activeSubject={activeSubject}
          onSelectSubject={onSelectSubject}
          disabled={isActive}
        />

        {/* Reset stats button */}
        <button
          onClick={onReset}
          title={isBn ? 'বর্তমান সেশনের পরিসংখ্যান রিসেট করুন' : 'Reset current session statistics'}
          className="p-3 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 hover:border-slate-600 text-slate-300 hover:text-white transition-all duration-200"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>

        {/* Module 2: Uncalibrated Hint Chip */}
        {!isCalibrated && (
          <button
            onClick={onOpenCalibration}
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-cyan-500/10 border border-cyan-400/40 text-cyan-300 hover:bg-cyan-500/20 text-xs font-mono transition"
            title={isBn ? 'নির্ভুল ফলাফলের জন্য ক্যালিব্রেট করুন' : 'Calibrate your baseline for higher detection accuracy'}
          >
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <span>{isBn ? 'আরও নির্ভুলতার জন্য ক্যালিব্রেট করুন ✨' : 'Calibrate for better accuracy ✨'}</span>
          </button>
        )}
      </div>

      {/* Right Controls: Mode Toggles & Settings Gear */}
      <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
        {/* Reading/Writing Mode Quick Toggle */}
        <button
          onClick={onToggleReadingMode}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-mono font-medium border transition-all duration-200 ${
            isReadingActive || readingMode === 'always'
              ? 'bg-cyan-950/70 border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.3)]'
              : 'bg-navy-900/60 border-slate-700 hover:border-slate-600 text-slate-300'
          }`}
          title="Reading/Writing Mode compensates EAR threshold for downward desk gaze"
        >
          <svg className="w-4 h-4 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
          <span className="hidden sm:inline">{isBn ? 'রিডিং মোড:' : 'Reading Mode:'}</span>
          <span className="uppercase font-bold text-cyan-400">
            {readingMode === 'auto' ? (isReadingActive ? 'AUTO (ACTIVE)' : 'AUTO') : readingMode}
          </span>
        </button>

        {/* Privacy Mode Toggle */}
        <button
          onClick={onTogglePrivacy}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-mono font-medium border transition-all duration-200 ${
            privacyMode
              ? 'bg-violet-950/60 border-violet-500 text-violet-300 shadow-[0_0_15px_rgba(139,92,246,0.4)]'
              : 'bg-navy-900/60 border-slate-700 hover:border-slate-600 text-slate-300'
          }`}
          title="Toggle Privacy Mode (Hides video feed, preserves 100% on-device detection)"
        >
          <div className={`w-2 h-2 rounded-full ${privacyMode ? 'bg-violet-400 animate-pulse' : 'bg-slate-500'}`} />
          <span className="hidden sm:inline">{isBn ? 'প্রাইভেসি:' : 'Privacy:'}</span>
          <span>{privacyMode ? (isBn ? 'চালু' : 'ON') : (isBn ? 'বন্ধ' : 'OFF')}</span>
        </button>

        {/* Phone Detection Quick Menu */}
        {onTogglePhone && (
          <div className="relative">
            <button
              onClick={() => setShowPhoneMenu(!showPhoneMenu)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-mono font-medium border transition-all duration-200 ${
                phoneEnabled
                  ? 'bg-amber-950/70 border-amber-500 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.3)]'
                  : 'bg-navy-900/60 border-slate-700 hover:border-slate-600 text-slate-400'
              }`}
              title={isBn ? 'ফোন ডিটেকশন ও অনুমোদন মেনু' : 'Phone Detection and Allowed Mode Menu'}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isBn ? 'ফোন:' : 'Phone:'}</span>
              <span className="font-bold">
                {phoneEnabled
                  ? phoneAllowedMode !== 'off'
                    ? isBn ? 'অনুমোদিত' : 'ALLOWED'
                    : isBn ? 'চালু' : 'ON'
                  : isBn ? 'বন্ধ' : 'OFF'}
              </span>
            </button>

            {showPhoneMenu && (
              <div className="absolute right-0 top-full mt-2 w-52 rounded-xl bg-slate-900 border border-amber-500/30 shadow-2xl p-2 z-50 text-xs font-mono space-y-1">
                <button
                  onClick={() => {
                    onTogglePhone(!phoneEnabled);
                    setShowPhoneMenu(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-white flex justify-between items-center"
                >
                  <span>{isBn ? 'ফোন ডিটেকশন' : 'Phone Detection'}</span>
                  <span className={phoneEnabled ? 'text-amber-400 font-bold' : 'text-slate-500'}>
                    {phoneEnabled ? (isBn ? 'চালু' : 'ON') : (isBn ? 'বন্ধ' : 'OFF')}
                  </span>
                </button>
                {phoneEnabled && onSelectPhoneAllowedMode && (
                  <div className="border-t border-slate-800 pt-1 mt-1 space-y-0.5">
                    <span className="text-[10px] text-slate-400 px-2 block">
                      {isBn ? 'ফোন অনুমোদিত মোড:' : 'Phone Allowed Mode:'}
                    </span>
                    {[
                      { key: 'off', label: isBn ? 'বন্ধ (ডিস্ট্র্যাকশন ধরবে)' : 'Off (Detect Distraction)' },
                      { key: '5min', label: isBn ? '৫ মিনিট অনুমোদন' : 'Allow 5 mins' },
                      { key: '15min', label: isBn ? '১৫ মিনিট অনুমোদন' : 'Allow 15 mins' },
                      { key: 'until_end', label: isBn ? 'সেশন শেষ পর্যন্ত' : 'Allow Until End' },
                    ].map((opt) => (
                      <button
                        key={opt.key}
                        onClick={() => {
                          onSelectPhoneAllowedMode(opt.key);
                          setShowPhoneMenu(false);
                        }}
                        className={`w-full text-left px-2 py-1 rounded text-[11px] ${
                          phoneAllowedMode === opt.key
                            ? 'bg-amber-500/20 text-amber-300 font-bold'
                            : 'hover:bg-slate-800 text-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Recalibrate Button */}
        <button
          onClick={onOpenCalibration}
          className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 hover:border-cyan-500/40 text-slate-300 hover:text-cyan-300 transition"
          title="Open Calibration Wizard"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
        </button>

        {/* Settings Drawer Button */}
        <button
          onClick={onOpenSettings}
          className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 hover:border-cyan-500/40 text-slate-300 hover:text-cyan-300 transition"
          title="Open Settings"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>
      </div>
    </div>
  );
}
