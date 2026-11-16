/**
 * FocusMate AI - Module 3 Master Application
 * Real-time attention, drowsiness & fatigue detection web app for students.
 *
 * Module 3 Enhancements:
 * - Student Account & Custom User Authentication (SimpleJWT HttpOnly cookie)
 * - Offline-first Session Recording Pipeline with Crash Recovery (IndexedDB)
 * - Automatic Exponential Backoff Cloud Synchronization
 * - Academic Subject Selector & Study Session Analytics Breakdown
 * - Session Summary Modal & Interactive Timeline Bucket Visualizer
 * - Historical Study Log with CSV/JSON Export
 * - Privacy Guarantee: 100% On-Device WebAssembly Vision & Zero Facial Data Sent to Backend
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// Contexts & Auth/Sync
import { useAuth } from './context/AuthContext';
import { useSync } from './context/SyncContext';
import { useSessionRecorder } from './hooks/useSessionRecorder';

// Hooks & Lib
import { useCamera } from './hooks/useCamera';
import { useFaceLandmarker } from './hooks/useFaceLandmarker';
import { useAttentionEngine } from './hooks/useAttentionEngine';
import { useCalibration } from './hooks/useCalibration';
import { useAlerts } from './hooks/useAlerts';
import { checkBackendHealth } from './api/client';
import { ATTENTION_STATES } from './lib/constants';
import { loadSettings, saveSettings } from './lib/sensitivity';

// UI Components
import { BackgroundFX } from './components/BackgroundFX';
import { CameraHUD } from './components/CameraHUD';
import { StatusOrb } from './components/StatusOrb';
import { MetricsGrid } from './components/MetricCard';
import { ControlBar } from './components/ControlBar';
import { PermissionGate } from './components/PermissionGate';
import { CalibrationWizard } from './components/CalibrationWizard';
import { AlertOverlay } from './components/AlertOverlay';
import { SettingsPanel } from './components/SettingsPanel';
import { DebugPanel } from './components/DebugPanel';
import AuthModal from './components/AuthModal';
import AccountMenu from './components/AccountMenu';
import SyncBadge from './components/SyncBadge';
import SessionSummary from './components/SessionSummary';
import HistoryList from './components/HistoryList';
import DraftRecoveryPrompt from './components/DraftRecoveryPrompt';

export default function App() {
  const { isAuthenticated, user } = useAuth();
  const { saveCompletedSession } = useSync();

  // Local Settings & State
  const [settings, setSettings] = useState(() => loadSettings());
  const [privacyMode, setPrivacyMode] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDebugOpen, setIsDebugOpen] = useState(false);
  const [fps, setFps] = useState(60);

  // Active Subject
  const [activeSubject, setActiveSubject] = useState(null);

  // Module 3 Modals
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [summaryData, setSummaryData] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  // FPS calculation references
  const fpsFrameCountRef = useRef(0);
  const fpsLastTimeRef = useRef(performance.now());

  // Backend Connectivity Health Status
  const [backendStatus, setBackendStatus] = useState({
    checking: true,
    connected: false,
    service: null,
    module: null,
    error: null,
  });

  // Canvas ref for drawing landmarks overlay
  const canvasRef = useRef(null);

  // 1. Camera Hook
  const {
    videoRef,
    start: startCamera,
    stop: stopCamera,
    isActive: isCameraActive,
    error: cameraError,
    clearError: clearCameraError,
  } = useCamera();

  // 2. MediaPipe Vision Landmarker Hook
  const {
    isLoading: isModelLoading,
    isReady: isModelReady,
    delegateUsed,
    error: modelError,
    detect: detectFace,
  } = useFaceLandmarker();

  // 3. Calibration Wizard Hook
  const {
    isWizardOpen,
    currentStep,
    countdown,
    profile,
    error: calibrationError,
    openWizard,
    closeWizard,
    skipCalibration,
    startStep,
    restartCalibration,
    finishAndSaveProfile,
    resetToDefaults: resetCalibrationProfile,
    feedFrame,
  } = useCalibration();

  // 4. Alert System Hook
  const {
    activeAlert,
    unlockAudio,
    startSession: startAlertSession,
    stopSession: stopAlertSession,
    processEngineState,
    dismissAlert,
  } = useAlerts({ settings });

  // 5. Attention Engine & Analytics Loop Hook
  const { engineState, resetSession } = useAttentionEngine({
    videoRef,
    canvasRef,
    isRunning: isCameraActive,
    privacyMode,
    detectFace,
    calibrationProfile: profile,
    sensitivity: settings.sensitivity,
    gentleMode: settings.gentleMode,
    manualReadingMode: settings.readingMode === 'always',
    onFrameData: feedFrame,
  });

  // 6. Module 3 Session Recording & Crash Recovery Hook
  const {
    isRecording,
    start: startRecording,
    tick: tickRecording,
    recordEvent,
    recordBlink,
    stop: stopRecording,
    recoverableDraft,
    recoverDraft,
    discardDraft,
  } = useSessionRecorder();

  // Event tracking references to prevent duplicate triggers
  const prevBlinkCountRef = useRef(0);
  const prevYawningRef = useRef(false);
  const prevMicrosleepRef = useRef(false);
  const prevReadingModeRef = useRef(false);
  const prevAlertRef = useRef(null);

  // Live recording updates during camera session
  useEffect(() => {
    if (isCameraActive && isRecording) {
      tickRecording(engineState.state, {
        perclos: engineState.perclos,
        ear: engineState.smoothedEAR,
        mar: engineState.mar,
      });

      // Track blinks
      if (engineState.blinkCount > prevBlinkCountRef.current) {
        const blinksToAdd = engineState.blinkCount - prevBlinkCountRef.current;
        for (let i = 0; i < blinksToAdd; i++) recordBlink();
        prevBlinkCountRef.current = engineState.blinkCount;
      }

      // Track yawns
      if (engineState.isYawning && !prevYawningRef.current) {
        recordEvent('yawn', { mar: engineState.mar });
      }
      prevYawningRef.current = engineState.isYawning;

      // Track microsleep
      if (engineState.isMicrosleep && !prevMicrosleepRef.current) {
        recordEvent('microsleep', { ear: engineState.smoothedEAR });
      }
      prevMicrosleepRef.current = engineState.isMicrosleep;

      // Track reading mode transitions
      if (engineState.isReadingMode !== prevReadingModeRef.current) {
        recordEvent(engineState.isReadingMode ? 'mode_reading_on' : 'mode_reading_off');
        prevReadingModeRef.current = engineState.isReadingMode;
      }
    }
  }, [isCameraActive, isRecording, engineState, tickRecording, recordBlink, recordEvent]);

  // Track discrete alert events
  useEffect(() => {
    if (isRecording && activeAlert && activeAlert !== prevAlertRef.current) {
      const type = `alert_l${activeAlert.level || 1}`;
      recordEvent(type, { reason: activeAlert.reason });
      prevAlertRef.current = activeAlert;
    }
  }, [isRecording, activeAlert, recordEvent]);

  // Tab visibility change events
  useEffect(() => {
    const handleVisibility = () => {
      if (isRecording) {
        recordEvent(document.hidden ? 'tab_hidden' : 'tab_visible');
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [isRecording, recordEvent]);

  // Sync engine state to alert manager
  useEffect(() => {
    if (isCameraActive) {
      processEngineState(engineState, engineState.reasons);
    }
  }, [isCameraActive, engineState, processEngineState]);

  // Check backend health on initial load
  useEffect(() => {
    let isCancelled = false;

    async function checkHealth() {
      setBackendStatus((prev) => ({ ...prev, checking: true }));
      const result = await checkBackendHealth();
      if (!isCancelled) {
        if (result.ok) {
          setBackendStatus({
            checking: false,
            connected: true,
            service: result.data.service,
            module: result.data.module,
            error: null,
          });
        } else {
          setBackendStatus({
            checking: false,
            connected: false,
            service: null,
            module: null,
            error: result.error,
          });
        }
      }
    }

    checkHealth();
    return () => {
      isCancelled = true;
    };
  }, []);

  // Keyboard shortcut listener: 'D' for Debug Panel
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName)) return;
      if (e.key === 'd' || e.key === 'D') {
        setIsDebugOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Update Settings handler
  const handleUpdateSetting = (key, val) => {
    const updated = { ...settings, [key]: val };
    setSettings(updated);
    saveSettings(updated);
  };

  // Reset Settings to defaults
  const handleResetDefaults = () => {
    const def = {
      sensitivity: 'medium',
      gentleMode: false,
      soundEnabled: true,
      voiceAlerts: true,
      volume: 0.7,
      vibration: true,
      readingMode: 'auto',
      language: 'bn',
    };
    setSettings(def);
    saveSettings(def);
  };

  // Handle Start Session
  const handleStartSession = async () => {
    unlockAudio();
    const success = await startCamera();
    if (success) {
      resetSession();
      prevBlinkCountRef.current = 0;
      prevYawningRef.current = false;
      prevMicrosleepRef.current = false;
      startAlertSession();
      startRecording(activeSubject);
    }
  };

  // Handle Stop Session & Record
  const handleStopSession = async () => {
    stopCamera();
    stopAlertSession();

    const result = await stopRecording();
    if (result && result.isEligible) {
      const { payload, isGuest } = await saveCompletedSession(result.data, {
        subjectId: activeSubject?.id,
        sensitivity: settings.sensitivity,
        gentleMode: settings.gentleMode,
        calibrated: Boolean(profile?.isCalibrated),
        notes: '',
      });
      setSummaryData({ ...payload, subject: activeSubject, isGuest });
    } else {
      setToastMessage('সেশনটি ৩০ সেকেন্ডের কম হওয়ায় সেভ করা হয়নি।');
      setTimeout(() => setToastMessage(''), 3500);
    }
  };

  // Handle Draft Recovery
  const handleRecoverDraft = async () => {
    const recovered = await recoverDraft();
    if (recovered && recovered.data) {
      const { payload, isGuest } = await saveCompletedSession(recovered.data, {
        subjectId: recovered.subject?.id,
        sensitivity: settings.sensitivity,
        gentleMode: settings.gentleMode,
        calibrated: Boolean(profile?.isCalibrated),
        notes: 'Recovered from unexpected browser close',
      });
      setSummaryData({ ...payload, subject: recovered.subject, isGuest });
    }
  };

  // Open Calibration (ensure camera is live)
  const handleOpenCalibration = async () => {
    unlockAudio();
    if (!isCameraActive) {
      await startCamera();
    }
    openWizard();
  };

  // Measure rough render FPS
  useEffect(() => {
    let animId;
    const updateFps = (now) => {
      fpsFrameCountRef.current += 1;
      const elapsed = now - fpsLastTimeRef.current;
      if (elapsed >= 1000) {
        setFps(Math.round((fpsFrameCountRef.current * 1000) / elapsed));
        fpsFrameCountRef.current = 0;
        fpsLastTimeRef.current = now;
      }
      animId = requestAnimationFrame(updateFps);
    };
    animId = requestAnimationFrame(updateFps);
    return () => cancelAnimationFrame(animId);
  }, []);

  // Container motion stagger variants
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
    <div className="relative min-h-screen text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Background Atmosphere FX */}
      <BackgroundFX state={isCameraActive ? engineState.state : ATTENTION_STATES.IDLE} />

      {/* Multi-Level Alert Overlay */}
      <AlertOverlay
        alert={activeAlert}
        onDismiss={dismissAlert}
      />

      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-slate-900/90 border border-amber-500/40 text-amber-300 text-xs font-semibold shadow-2xl backdrop-blur-md flex items-center gap-2"
          >
            <span>ℹ️</span>
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Camera Permission / Device Error Modal */}
      <PermissionGate
        error={cameraError}
        onRetry={handleStartSession}
        onDismiss={clearCameraError}
      />

      {/* Calibration Wizard Modal */}
      <CalibrationWizard
        isOpen={isWizardOpen}
        currentStep={currentStep}
        countdown={countdown}
        profile={profile}
        error={calibrationError}
        onStartStep={startStep}
        onSkip={skipCalibration}
        onClose={closeWizard}
        onRestart={restartCalibration}
        onFinish={finishAndSaveProfile}
        onUseDefaults={resetCalibrationProfile}
      />

      {/* Slide-in Settings Drawer */}
      <SettingsPanel
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSetting={handleUpdateSetting}
        onResetDefaults={handleResetDefaults}
        onOpenCalibration={handleOpenCalibration}
        onOpenDebug={() => setIsDebugOpen(true)}
      />

      {/* Floating Telemetry Debug Panel [D] */}
      <DebugPanel
        isOpen={isDebugOpen}
        onClose={() => setIsDebugOpen(false)}
        engineState={{
          ...engineState,
          yawnCount10m: engineState.sessionYawnCount,
          microsleepDetected: engineState.isMicrosleep,
          blinkRate: engineState.blinkRatePerMin,
          avgBlinkDurationMs: (engineState.avgBlinkDurationS || 0) * 1000,
          gaze: {
            horizontal: engineState.gazeH,
            vertical: engineState.gazeV,
            isLookingAtScreen: engineState.isGazeOnScreen,
          },
        }}
        calibrationProfile={profile}
        activeSettings={settings}
        fps={fps}
      />

      {/* Module 3 Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        defaultMode={authMode}
      />

      {/* Module 3 History Modal */}
      <HistoryList
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
      />

      {/* Module 3 Session Summary Modal */}
      {summaryData && (
        <SessionSummary
          sessionData={summaryData}
          onClose={() => setSummaryData(null)}
          onSaveNotes={(notes) => {
            setSummaryData((prev) => ({ ...prev, notes }));
          }}
        />
      )}

      {/* Top Sci-Fi Header */}
      <header className="relative z-20 border-b border-cyan-500/15 bg-navy-950/60 backdrop-blur-xl sticky top-0 px-4 lg:px-8 py-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Logo & Tagline */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 via-violet-500 to-emerald-400 p-[1.5px] shadow-[0_0_15px_rgba(34,211,238,0.4)]">
              <div className="w-full h-full bg-[#070b18] rounded-[10px] flex items-center justify-center">
                <svg className="w-5 h-5 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-heading text-xl font-extrabold tracking-wider bg-gradient-to-r from-cyan-400 via-teal-300 to-violet-400 bg-clip-text text-transparent">
                  FocusMate AI
                </h1>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300">
                  MODULE 3
                </span>
                {profile?.isCalibrated && (
                  <span className="hidden sm:inline-block text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
                    CALIBRATED
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Your AI study mate that keeps you awake and focused.
              </p>
            </div>
          </div>

          {/* Right Badges & Controls */}
          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Sync Badge */}
            <SyncBadge
              onOpenAuth={() => {
                setAuthMode('login');
                setIsAuthOpen(true);
              }}
            />

            {/* Account Menu */}
            <AccountMenu
              onOpenAuth={(mode) => {
                setAuthMode(mode || 'login');
                setIsAuthOpen(true);
              }}
              onOpenHistory={() => setIsHistoryOpen(true)}
            />

            {/* Debug Panel Toggle Pill */}
            <button
              onClick={() => setIsDebugOpen((prev) => !prev)}
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 hover:border-cyan-500/40 text-[11px] font-mono text-slate-400 hover:text-cyan-300 transition"
              title="Toggle Live Telemetry Debug Panel (or press 'D')"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
              <span>DEBUG [D]</span>
            </button>

            {/* Privacy Guarantee Pill */}
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-mono text-emerald-300">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <span>100% On-Device AI</span>
            </div>

            {/* Backend Connectivity Badge */}
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono border backdrop-blur-md transition-all ${
                backendStatus.connected
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}
              title={
                backendStatus.connected
                  ? 'Backend health endpoint active at /api/health/'
                  : `Backend offline (${backendStatus.error || 'Cannot reach http://localhost:8000'})`
              }
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  backendStatus.connected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'
                }`}
              />
              <span className="hidden sm:inline">{backendStatus.connected ? 'Backend OK' : 'Offline'}</span>
            </div>

            {/* Settings Gear Pill */}
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-cyan-400 text-slate-300 hover:text-cyan-300 transition"
              title="System Settings"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Main Study Cockpit */}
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
              onStart={handleStartSession}
              onStop={handleStopSession}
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

          {/* Central Workspace: Responsive Layout */}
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
        </motion.div>
      </main>

      {/* Cyber Footer */}
      <footer className="relative z-20 border-t border-cyan-500/10 py-4 px-6 text-center text-xs font-mono text-slate-400 bg-navy-950/40 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>FocusMate AI • Module 3 Production Build</span>
          <span className="text-cyan-400/80">
            Privacy Guaranteed: Zero video or biometric data transmitted to servers
          </span>
          <span>Port 5173 (Vite) ↔ Port 8000 (Django)</span>
        </div>
      </footer>
    </div>
  );
}
