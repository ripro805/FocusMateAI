/**
 * FocusMate AI - Live Study Session Cockpit (LivePage)
 * 100% on-device vision AI with real-time feedback, face mesh HUD, cognitive status orb,
 * and live biometric telemetry cards.
 */

import React from 'react';
import { motion } from 'framer-motion';

import { CameraHUD } from '../components/CameraHUD';
import { StatusOrb } from '../components/StatusOrb';
import { MetricsGrid } from '../components/MetricCard';
import { ControlBar } from '../components/ControlBar';
import DraftRecoveryPrompt from '../components/DraftRecoveryPrompt';
import PomodoroPanel from '../components/pomodoro/PomodoroPanel';
import BreakScreen from '../components/pomodoro/BreakScreen';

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
}) {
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

        {/* Central Workspace: Break Screen if in Break Phase; else Camera HUD & Metrics */}
        {pomodoroState?.isBreak ? (
          <motion.div variants={itemVariants} className="w-full">
            <BreakScreen
              isLongBreak={pomodoroState.isLongBreak}
              remainingSeconds={pomodoroState.remainingSeconds}
              onSkipBreak={onSkipBreak}
              onExtendBreak={onExtendBreak}
              extensionsCount={pomodoroState.breakExtensionsCount}
              language={profile?.language || 'bn'}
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
    </main>
  );
}
