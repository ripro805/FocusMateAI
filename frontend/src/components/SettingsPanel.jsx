/**
 * FocusMate AI - SettingsPanel Component (Module 2)
 * Slide-in futuristic cyberpunk configuration drawer.
 * Supports:
 * - Sensitivity presets (Low, Medium, High)
 * - Gentle Mode (caps alerts to Level 1 visual glow only)
 * - Sound alerts & volume slider
 * - Web Speech voice alerts toggle
 * - Vibration toggle
 * - Language selection (Bengali / English)
 * - Reading/Writing mode (Auto, Always On, Off)
 * - Calibration trigger & Reset to defaults
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SENSITIVITY_PRESETS } from '../lib/sensitivity';
import { PhoneSettingsPanel } from './phone/PhoneSettingsPanel';
import { ExtensionConnectCard } from './extension/ExtensionConnectCard';
import ThemeSelector from './themes/ThemeSelector';

export function SettingsPanel({
  isOpen,
  onClose,
  settings,
  onUpdateSetting,
  onResetDefaults,
  onOpenCalibration,
  onOpenDebug,
  onTogglePhone,
  onShowFramingGuide,
}) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex justify-end">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        />

        {/* Slide-out Drawer */}
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 26, stiffness: 260 }}
          className="relative w-full max-w-md h-full bg-[#070c1b] border-l border-cyan-500/30 p-6 flex flex-col justify-between overflow-y-auto shadow-2xl z-10 text-slate-200"
        >
          {/* Top Section */}
          <div className="flex flex-col gap-6">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-cyan-500/20 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-heading font-bold text-lg text-white">
                    {settings.language === 'en' ? 'Settings' : 'সেটিংস'}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {settings.language === 'en' ? 'Focus, audio, theme & language' : 'ফোকাস, সাউন্ড, থিম ও ভাষা'}
                  </p>
                </div>
              </div>

              <button
                onClick={onClose}
                className="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* 1. Sensitivity Preset */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-mono font-semibold text-slate-300 uppercase flex items-center justify-between">
                <span>Detection Sensitivity</span>
                <span className="text-cyan-400 capitalize">{settings.sensitivity}</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {Object.keys(SENSITIVITY_PRESETS).map((key) => {
                  const isSelected = settings.sensitivity === key;
                  return (
                    <button
                      key={key}
                      onClick={() => onUpdateSetting('sensitivity', key)}
                      className={`py-2 px-3 rounded-lg text-xs font-mono font-semibold capitalize border transition-all ${
                        isSelected
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.4)]'
                          : 'bg-slate-900/80 border-slate-700 text-slate-400 hover:border-slate-500'
                      }`}
                    >
                      {key}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-400">
                {settings.sensitivity === 'low' && 'Tolerant to glances away. 2.0s drowsy trigger.'}
                {settings.sensitivity === 'medium' && 'Balanced default for focused study sessions (1.5s drowsy trigger).'}
                {settings.sensitivity === 'high' && 'Strict detection. Rapid 1.0s drowsy trigger.'}
              </p>
            </div>

            {/* 2. Gentle Mode Toggle */}
            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-700 flex items-center justify-between gap-3">
              <div className="flex flex-col">
                <span className="font-heading font-bold text-sm text-white flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-violet-400" />
                  Gentle Mode (শান্ত মোড)
                </span>
                <span className="text-[11px] text-slate-400 mt-0.5">
                  Caps alerts to Level 1 (visual edge glow only). No sounds or screen takeover. Ideal for late-night study.
                </span>
              </div>
              <button
                onClick={() => onUpdateSetting('gentleMode', !settings.gentleMode)}
                className={`w-12 h-6 rounded-full transition-colors duration-200 relative p-0.5 ${
                  settings.gentleMode ? 'bg-violet-600' : 'bg-slate-700'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform duration-200 shadow ${
                    settings.gentleMode ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* 3. Audio & Voice Alerts */}
            <div className="flex flex-col gap-3 p-3.5 rounded-xl bg-slate-900/60 border border-slate-700">
              <span className="text-xs font-mono font-semibold text-slate-300 uppercase">
                Audio & Speech Alerts
              </span>

              {/* Sound Enabled */}
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-300">Sound Effects (Web Audio API)</span>
                <button
                  onClick={() => onUpdateSetting('soundEnabled', !settings.soundEnabled)}
                  className={`w-10 h-5 rounded-full transition-colors relative p-0.5 ${
                    settings.soundEnabled ? 'bg-cyan-500' : 'bg-slate-700'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white transition-transform ${
                      settings.soundEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Volume Slider */}
              {settings.soundEnabled && (
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] font-mono text-slate-400">
                    <span>Volume</span>
                    <span>{Math.round(settings.volume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={settings.volume}
                    onChange={(e) => onUpdateSetting('volume', parseFloat(e.target.value))}
                    className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                  />
                </div>
              )}

              {/* Voice Alerts Toggle */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <span className="text-xs text-slate-300">Spoken Voice Warning (Web Speech)</span>
                <button
                  onClick={() => onUpdateSetting('voiceAlerts', !settings.voiceAlerts)}
                  className={`w-10 h-5 rounded-full transition-colors relative p-0.5 ${
                    settings.voiceAlerts ? 'bg-cyan-500' : 'bg-slate-700'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white transition-transform ${
                      settings.voiceAlerts ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Vibration Toggle */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <span className="text-xs text-slate-300">Haptic Vibration (Supported devices)</span>
                <button
                  onClick={() => onUpdateSetting('vibration', !settings.vibration)}
                  className={`w-10 h-5 rounded-full transition-colors relative p-0.5 ${
                    settings.vibration ? 'bg-cyan-500' : 'bg-slate-700'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white transition-transform ${
                      settings.vibration ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* 4. Reading / Writing Mode */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-mono font-semibold text-slate-300 uppercase flex items-center justify-between">
                <span>Reading / Writing Mode</span>
                <span className="text-cyan-400 capitalize">{settings.readingMode}</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {['auto', 'always', 'off'].map((mode) => (
                  <button
                    key={mode}
                    onClick={() => onUpdateSetting('readingMode', mode)}
                    className={`py-2 px-3 rounded-lg text-xs font-mono font-semibold capitalize border transition-all ${
                      settings.readingMode === mode
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.4)]'
                        : 'bg-slate-900/80 border-slate-700 text-slate-400 hover:border-slate-500'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-400">
                Auto mode dynamically compensates EAR when your head tilts downward 15°-45° for reading.
              </p>
            </div>

            {/* 5. Pomodoro & Focus Settings */}
            <div className="flex flex-col gap-3 p-3.5 rounded-xl bg-slate-900/60 border border-slate-700/80">
              <span className="text-xs font-mono font-semibold text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
                <span>🍅</span> Pomodoro & Timer Preferences
              </span>

              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-300">Break Chime (শান্ত ঘণ্টাধ্বনি)</span>
                <button
                  onClick={() => onUpdateSetting('pomodoroBreakChime', settings.pomodoroBreakChime === false)}
                  className={`w-11 h-6 rounded-full transition-colors p-1 ${
                    settings.pomodoroBreakChime !== false ? 'bg-cyan-500' : 'bg-slate-700'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white transition-transform ${
                      settings.pomodoroBreakChime !== false ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-300">Keep Screen Awake (Wake Lock)</span>
                <button
                  onClick={() => onUpdateSetting('keepScreenAwake', settings.keepScreenAwake === false)}
                  className={`w-11 h-6 rounded-full transition-colors p-1 ${
                    settings.keepScreenAwake !== false ? 'bg-cyan-500' : 'bg-slate-700'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white transition-transform ${
                      settings.keepScreenAwake !== false ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-300">Show Streak on Header</span>
                <button
                  onClick={() => onUpdateSetting('showStreakOnHeader', settings.showStreakOnHeader === false)}
                  className={`w-11 h-6 rounded-full transition-colors p-1 ${
                    settings.showStreakOnHeader !== false ? 'bg-cyan-500' : 'bg-slate-700'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white transition-transform ${
                      settings.showStreakOnHeader !== false ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* 6. Phone Detection (Module 9) */}
            <PhoneSettingsPanel
              enabled={Boolean(settings.phoneDetectionEnabled)}
              onToggle={(val) => (onTogglePhone ? onTogglePhone(val) : onUpdateSetting('phoneDetectionEnabled', val))}
              sensitivity={settings.phoneSensitivity || 'medium'}
              onSensitivityChange={(s) => onUpdateSetting('phoneSensitivity', s)}
              alertsEnabled={settings.phoneAlertsEnabled !== false}
              onAlertsToggle={(a) => onUpdateSetting('phoneAlertsEnabled', a)}
              onShowFramingGuide={onShowFramingGuide}
              lang={settings.language || 'bn'}
            />

            {/* 7. Browser Companion Extension (Module 10) */}
            <ExtensionConnectCard />

            {/* 8. Language Selection */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-700">
              <span className="text-xs font-mono font-semibold text-slate-300 uppercase">
                Language (ভাষা)
              </span>
              <div className="flex gap-1.5">
                <button
                  onClick={() => onUpdateSetting('language', 'bn')}
                  className={`px-3 py-1 rounded text-xs font-semibold ${
                    settings.language === 'bn' ? 'bg-cyan-500 text-navy-950 font-bold' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  বাংলা
                </button>
                <button
                  onClick={() => onUpdateSetting('language', 'en')}
                  className={`px-3 py-1 rounded text-xs font-semibold ${
                    settings.language === 'en' ? 'bg-cyan-500 text-navy-950 font-bold' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  English
                </button>
              </div>
            </div>

            {/* Module 16 Theme & Appearance */}
            <ThemeSelector />
          </div>

          {/* Bottom Action Buttons */}
          <div className="flex flex-col gap-2.5 pt-6 border-t border-cyan-500/20 mt-6">
            <button
              onClick={() => {
                onClose();
                onOpenCalibration();
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 text-navy-950 font-heading font-bold text-xs uppercase tracking-wider shadow-[0_0_15px_rgba(34,211,238,0.4)] hover:brightness-110 transition"
            >
              Recalibrate Face Profile
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  onClose();
                  onOpenDebug();
                }}
                className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-mono text-slate-300 transition"
              >
                Open Debug [D]
              </button>

              <button
                onClick={onResetDefaults}
                className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-rose-950/40 border border-slate-700 hover:border-rose-500/50 text-xs font-mono text-slate-400 hover:text-rose-300 transition"
              >
                Reset Defaults
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
