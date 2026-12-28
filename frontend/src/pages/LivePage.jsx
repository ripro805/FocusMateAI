/**
 * FocusMate AI - Live Study Session Cockpit (LivePage)
 * 100% on-device vision AI with real-time feedback, face mesh HUD, cognitive status orb,
 * and live biometric telemetry cards.
 */

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Smartphone, Maximize2, Coffee } from 'lucide-react';

import { CameraHUD } from '../components/CameraHUD';
import { StatusOrb } from '../components/StatusOrb';
import { MetricsGrid } from '../components/MetricCard';
import { ControlBar } from '../components/ControlBar';
import DraftRecoveryPrompt from '../components/DraftRecoveryPrompt';
import PomodoroPanel from '../components/pomodoro/PomodoroPanel';
import BreakScreen from '../components/pomodoro/BreakScreen';
import PhoneFramingGuide from '../components/deskstand/PhoneFramingGuide';
import { WebStatusChip } from '../components/extension/WebStatusChip';
import { useT, useI18n } from '../i18n/I18nContext';

export default function LivePage({
  videoRef,
  canvasRef,
  isCameraActive,
  onStartSession,
  onStopSession,
  resetSession,
  activeSubject,
  setActiveSubject,
  privacyMode,
  setPrivacyMode,
  settings,
  handleUpdateSetting,
  engineState,
  profile,
  handleOpenCalibration,
  setIsSettingsOpen,
  isModelLoading,
  isModelReady,
  modelError,
  delegateUsed,
  recoverableDraft,
  handleRecoverDraft,
  discardDraft,
  pomodoroState,
  onStartPomodoro,
  onStopPomodoro,
  onEndEarly,
  onSkipBreak,
  onExtendBreak,
  onDismissSmartBreak,
  lowPower = null,
  predictions = null,
  onApplyAdaptivePomodoro = null,
  phoneDetection = null,
  onTogglePhone = null,
  extension = null,
}) {
  const t = useT();
  const { locale } = useI18n();
  const [showFramingGuide, setShowFramingGuide] = useState(false);
  const [breakNudgeDismissed, setBreakNudgeDismissed] = useState(false);

  const isLowPower = lowPower?.isLowPowerMode || false;
  const breakNudgeMinute = predictions?.break_nudge_minute || 22;
  const activeMinutes = Math.floor((engineState?.totalActiveTime || 0) / 60);
  const shouldShowBreakNudge = isCameraActive && activeMinutes >= breakNudgeMinute && !breakNudgeDismissed && !pomodoroState?.isBreak;
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.05,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: 'easeOut' } },
  };

  return (
    <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto p-4 lg:p-8 flex flex-col gap-6">
      {/* Draft Recovery Prompt */}
      <DraftRecoveryPrompt
        draftData={recoverableDraft}
        onRecover={handleRecoverDraft}
        onDiscard={discardDraft}
      />

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="flex flex-col gap-6"
      >
        {/* Top Control Bar with Subject Picker */}
        <motion.div variants={itemVariants}>
          <ControlBar
            isActive={isCameraActive}
            onStart={onStartSession}
            onStop={onStopSession}
            activeSubject={activeSubject}
            onSelectSubject={setActiveSubject}
            privacyMode={privacyMode}
            onTogglePrivacy={() => setPrivacyMode((prev) => !prev)}
            readingMode={settings.readingMode}
            onToggleReadingMode={() => {
              const modes = ['auto', 'always', 'off'];
              const nextIdx = (modes.indexOf(settings.readingMode) + 1) % modes.length;
              handleUpdateSetting('readingMode', modes[nextIdx]);
            }}
            isReadingActive={engineState.isReadingMode}
            isCalibrated={Boolean(profile && profile.isCalibrated)}
            onOpenCalibration={handleOpenCalibration}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onReset={resetSession}
            isLoadingModel={isModelLoading}
            phoneEnabled={Boolean(settings.phoneDetectionEnabled)}
            onTogglePhone={onTogglePhone}
            phoneAllowedMode={phoneDetection?.allowedMode || 'off'}
            onSelectPhoneAllowedMode={phoneDetection?.setAllowMode}
          />
        </motion.div>

        {/* Pomodoro Panel (Free vs Pomodoro mode, presets, countdown ring) */}
        {pomodoroState && (
          <motion.div variants={itemVariants}>
            <PomodoroPanel
              pomodoroState={pomodoroState}
              isCameraActive={isCameraActive}
              onStartPomodoro={onStartPomodoro}
              onStopPomodoro={onStopPomodoro}
              onEndEarly={onEndEarly}
              onSkipBreak={onSkipBreak}
              onExtendBreak={onExtendBreak}
              onDismissSmartBreak={onDismissSmartBreak}
            />
          </motion.div>
        )}

        {/* Model Loading / Error Notices */}
        {isModelLoading && (
          <motion.div
            variants={itemVariants}
            className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/30 text-xs font-mono text-cyan-300 flex items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 animate-spin text-cyan-400" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <span>Initializing MediaPipe FaceLandmarker Neural Network (WebAssembly)...</span>
            </div>
            <span className="text-slate-400">float16 model</span>
          </motion.div>
        )}

        {modelError && (
          <motion.div
            variants={itemVariants}
            className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/50 text-xs font-mono text-rose-300 flex items-center gap-2"
          >
            <svg className="w-4 h-4 text-rose-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>Vision Model Notice: {modelError}</span>
          </motion.div>
        )}

        {/* Desk Stand & Low-Power Mode Toolbar */}
        <motion.div variants={itemVariants} className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl cyber-glass border border-slate-800 bg-slate-900/50">
          <div className="flex items-center gap-2">
            <button
              onClick={() => lowPower?.toggleLowPowerMode()}
              className={`px-3 py-1.5 rounded-xl text-xs font-heading font-semibold transition-all flex items-center gap-1.5 ${
                isLowPower
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                  : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 border border-slate-700/60'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>{isLowPower ? t('live.desk_stand_active') : t('live.desk_stand_mode')}</span>
            </button>

            <button
              onClick={() => setShowFramingGuide(true)}
              className="px-2.5 py-1.5 rounded-xl text-xs text-slate-400 hover:text-cyan-300 hover:bg-slate-800 transition-colors flex items-center gap-1.5"
              title={t('low_power.phone_guide_title')}
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('low_power.phone_guide_title')}</span>
            </button>

            {/* Web Companion Status Chip */}
            {extension && extension.isConnected && (
              <WebStatusChip
                category={extension.currentCategory}
                isTracking={isCameraActive}
                onAllowCurrentSite={() => extension.allowDomain()}
              />
            )}
          </div>

          {/* Adaptive Pomodoro Chip from Coach */}
          {predictions?.adaptive_pomodoro_minutes && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400 text-[11px]">
                {t('live.adaptive_pomo_chip', { mins: predictions.adaptive_pomodoro_minutes })}
              </span>
              {onApplyAdaptivePomodoro && (
                <button
                  onClick={() => onApplyAdaptivePomodoro(predictions.adaptive_pomodoro_minutes)}
                  className="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 border border-cyan-500/30 transition-colors"
                >
                  {t('live.apply_suggestion')}
                </button>
              )}
            </div>
          )}
        </motion.div>

        {/* Battery Low Warning */}
        {lowPower?.showBatteryWarning && (
          <motion.div
            variants={itemVariants}
            className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2">
              <span className="text-base">🪫</span>
              <span>{t('low_power.battery_warning')}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  lowPower.toggleLowPowerMode(true);
                  lowPower.dismissBatteryWarning();
                }}
                className="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 font-semibold text-[11px] hover:bg-amber-400"
              >
                {t('low_power.enable')}
              </button>
              <button
                onClick={() => lowPower.dismissBatteryWarning()}
                className="text-amber-400 hover:text-amber-200 text-xs px-1"
              >
                ✕
              </button>
            </div>
          </motion.div>
        )}

        {/* Fatigue Onset Break Nudge */}
        {shouldShowBreakNudge && (
          <motion.div
            variants={itemVariants}
            className="p-3.5 rounded-xl bg-gradient-to-r from-violet-900/60 to-cyan-950/60 border border-cyan-500/40 text-xs text-cyan-200 flex items-center justify-between gap-3 shadow-lg animate-in slide-in-from-top-2"
          >
            <div className="flex items-center gap-2.5">
              <span className="text-lg animate-bounce">☕</span>
              <div>
                <span className="font-semibold text-white block">
                  {t('live.fatigue_onset_detected', { minute: breakNudgeMinute })}
                </span>
                <span className="text-slate-300">
                  {t('live.take_a_break')}
                </span>
              </div>
            </div>
            <button
              onClick={() => setBreakNudgeDismissed(true)}
              className="text-slate-400 hover:text-white px-2 py-1 text-xs"
            >
              ✕
            </button>
          </motion.div>
        )}

        {/* Central Workspace: Break Screen if in Break Phase; else Camera HUD & Metrics */}
        {pomodoroState?.isBreak ? (
          <motion.div variants={itemVariants} className="w-full">
            <BreakScreen
              isLongBreak={pomodoroState.isLongBreak}
              remainingSeconds={pomodoroState.remainingSeconds}
              onSkipBreak={onSkipBreak}
              onExtendBreak={onExtendBreak}
              extensionsCount={pomodoroState.breakExtensionsCount}
              language={locale}
            />
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Camera HUD (5 cols on large screens) */}
            <motion.div variants={itemVariants} className="lg:col-span-5 flex flex-col gap-4">
              <CameraHUD
                videoRef={videoRef}
                canvasRef={canvasRef}
                isActive={isCameraActive}
                isModelReady={isModelReady}
                faceFound={engineState.faceFound}
                isLowLight={engineState.isLowLight}
                privacyMode={privacyMode}
                smoothedEAR={engineState.smoothedEAR}
                smoothedYaw={engineState.relativeYaw ?? engineState.smoothedYaw}
                smoothedPitch={engineState.relativePitch ?? engineState.smoothedPitch}
                isReadingMode={engineState.isReadingMode}
                relativePitch={engineState.relativePitch ?? engineState.smoothedPitch}
                mar={engineState.mar}
                gaze={{
                  horizontal: engineState.gazeH,
                  vertical: engineState.gazeV,
                  isLookingAtScreen: engineState.isGazeOnScreen,
                }}
                isYawning={engineState.isYawning}
                phoneState={phoneDetection?.status?.state || 'none'}
                phoneConfidence={phoneDetection?.status?.confidence || 0}
                phoneTracks={settings.phoneShowBoxes !== false ? (phoneDetection?.tracks || []) : []}
                lang={locale}
              />

              {/* Hardware Acceleration & Pipeline Status Info */}
              <div className="cyber-glass rounded-xl p-3 border border-cyan-500/15 flex items-center justify-between text-xs font-mono text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-cyan-400" />
                  ACCELERATION: <strong className="text-cyan-300">{delegateUsed || 'DETECTING'}</strong>
                </span>
                <span>468 NODES • 10 FPS REACT LOOP</span>
              </div>
            </motion.div>

            {/* Right Column: Status Orb & Real-time Metrics (7 cols on large screens) */}
            <motion.div variants={itemVariants} className="lg:col-span-7 flex flex-col gap-6">
              {/* Cognitive Status Orb */}
              <StatusOrb
                state={engineState.state}
                isActive={isCameraActive}
                reasons={engineState.reasons}
                fatigueLevel={engineState.fatigueLevel}
              />

              {/* Telemetry Metric Cards */}
              <MetricsGrid
                focusScore={engineState.focusScore}
                focusStreak={engineState.focusStreak}
                bestFocusStreak={engineState.bestFocusStreak}
                blinkCount={engineState.blinkCount}
                blinkRate={engineState.blinkRatePerMin}
                avgBlinkDurationMs={(engineState.avgBlinkDurationS || 0) * 1000}
                smoothedEAR={engineState.smoothedEAR}
                earThreshold={engineState.earThreshold}
                smoothedYaw={engineState.relativeYaw ?? engineState.smoothedYaw}
                smoothedPitch={engineState.relativePitch ?? engineState.smoothedPitch}
                timeline={engineState.timeline}
                totalActiveTime={engineState.totalActiveTime}
                perclos={engineState.perclos}
                microsleepDetected={engineState.isMicrosleep}
                yawnCount10m={engineState.sessionYawnCount}
                isYawning={engineState.isYawning}
                mar={engineState.mar}
                gaze={{
                  horizontal: engineState.gazeH,
                  vertical: engineState.gazeV,
                  isLookingAtScreen: engineState.isGazeOnScreen,
                  isDistracted: engineState.isGazeDistracted,
                }}
                isReadingMode={engineState.isReadingMode}
              />
            </motion.div>
          </div>
        )}
      </motion.div>

      {/* Phone Framing Setup Guide Modal */}
      <PhoneFramingGuide
        isOpen={showFramingGuide}
        onClose={() => setShowFramingGuide(false)}
      />
    </main>
  );
}
