/**
 * FocusMate AI - Module 4 Master Application
 * Real-time attention, drowsiness & fatigue detection web app with deep study analytics.
 *
 * Module 4 Enhancements:
 * - Immersive Analytics Dashboard with 11 REST API endpoints & pure on-device parity for guests
 * - 24-hour chronotype analysis & 7x24 weekday-hour focus heatmap
 * - 26-week activity calendar heatmap with quantile distribution
 * - Dual-axis daily study trends & state distribution donuts
 * - Deterministic, rule-based AI insights & actionable suggestions (no external LLM calls)
 * - Single-session deep dive with interactive 10-second timeline strip & event markers
 * - Weekly executive report with PDF-ready print stylesheets
 * - React Router code-splitting with React.lazy + Suspense for instantaneous live vision loading
 * - Privacy Guarantee: 100% On-Device WebAssembly Vision & Zero Facial Data Sent to Backend
 */

import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, NavLink, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

// Contexts & Auth/Sync
import { useAuth } from './context/AuthContext';
import { useSync } from './context/SyncContext';
import { useSessionRecorder } from './hooks/useSessionRecorder';
import { useExtension } from './hooks/useExtension';
import { extensionBridge } from './lib/extension/bridge';

// Hooks & Lib
import { useCamera } from './hooks/useCamera';
import { useFaceLandmarker } from './hooks/useFaceLandmarker';
import { useAttentionEngine } from './hooks/useAttentionEngine';
import { useCalibration } from './hooks/useCalibration';
import { useAlerts } from './hooks/useAlerts';
import { checkBackendHealth } from './api/client';
import { ATTENTION_STATES } from './lib/constants';
import { loadSettings, saveSettings } from './lib/sensitivity';
import { getActiveTaskFromStorage } from './lib/tasks/taskUtils';

// Modals & Floating UI Components
import { BackgroundFX } from './components/BackgroundFX';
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
import PwaManager from './components/pwa/PwaManager';

// Module 5 Gamification & Pomodoro
import { usePomodoro } from './hooks/usePomodoro';
import { useGamification } from './hooks/useGamification';
import XPBar from './components/gamification/XPBar';
import ShareDialog from './components/gamification/ShareDialog';
import RewardsModal from './components/gamification/RewardsModal';

// Module 7 AI Coach & Low-Power / i18n
import { useLowPowerMode } from './hooks/useLowPowerMode';
import { useCoachPredictions } from './hooks/useCoachPredictions';
import { useT } from './i18n/I18nContext';

// Module 15 Ambient Sounds Engine
import { AmbientAudioProvider, useAmbientAudio } from './context/AmbientAudioContext';
import AmbientSoundsPanel from './components/audio/AmbientSoundsPanel';

// Module 16 Advanced Custom Themes
import { ThemeProvider } from './context/ThemeContext';

// Module 17 Multi-Profile Support
import { ProfileProvider, useStudentProfiles } from './context/ProfileContext';
import ProfileSwitcher from './components/profiles/ProfileSwitcher';

// Module 9 On-Device Phone Detection
import { usePhoneDetection } from './hooks/usePhoneDetection';
import { PhoneConsentDialog } from './components/phone/PhoneConsentDialog';
const LabPhonePage = import.meta.env.DEV ? lazy(() => import('./pages/LabPhonePage').then((m) => ({ default: m.LabPhonePage }))) : null;

// Page Components
import LivePage from './pages/LivePage';
import EmailVerificationBanner from './components/EmailVerificationBanner';

// Lazy Loaded Pages
const LandingPage = lazy(() => import('./pages/LandingPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const SessionDetailPage = lazy(() => import('./pages/SessionDetailPage'));
const WeeklyReportPage = lazy(() => import('./pages/WeeklyReportPage'));
const AchievementsPage = lazy(() => import('./pages/AchievementsPage'));
const CoachPage = lazy(() => import('./pages/CoachPage'));

// Legal & Transparency Pages
const PrivacyPage = lazy(() => import('./pages/legal/PrivacyPage'));
const TermsPage = lazy(() => import('./pages/legal/TermsPage'));
const SafetyPage = lazy(() => import('./pages/legal/SafetyPage'));
const AboutPage = lazy(() => import('./pages/legal/AboutPage'));
const ContactPage = lazy(() => import('./pages/legal/ContactPage'));
const OpenSourceCreditsPage = lazy(() => import('./pages/legal/OpenSourceCreditsPage'));
const RefundPolicyPage = lazy(() => import('./pages/legal/RefundPolicyPage'));
const PricingTermsPage = lazy(() => import('./pages/legal/PricingTermsPage'));

// Module 11 Billing & Payment Pages
const PricingPage = lazy(() => import('./pages/PricingPage'));
const UpgradePage = lazy(() => import('./pages/UpgradePage'));
const BillingPage = lazy(() => import('./pages/BillingPage'));
const BillingReturnPage = lazy(() => import('./pages/BillingReturnPage'));
const ReceiptDetailPage = lazy(() => import('./pages/ReceiptDetailPage'));
const MockGatewayPage = import.meta.env.DEV ? lazy(() => import('./pages/MockGatewayPage').then((m) => ({ default: m.MockGatewayPage }))) : null;

// Module 12 Organization & Classroom Pages
const OrgDashboardPage = lazy(() => import('./pages/org/OrgDashboardPage'));
const OrgMembersPage = lazy(() => import('./pages/org/OrgMembersPage'));
const OrgSeatsPage = lazy(() => import('./pages/org/OrgSeatsPage'));
const ClassroomDetailPage = lazy(() => import('./pages/org/ClassroomDetailPage'));
const ClassroomListPage = lazy(() => import('./pages/classes/ClassroomListPage'));
const ClassroomStudentPage = lazy(() => import('./pages/classes/ClassroomStudentPage'));

// Module 13 Smart Task Planner Page
const TasksPage = lazy(() => import('./pages/TasksPage'));

// Module 14 Smart Scheduling & Calendar Page
const SchedulePage = lazy(() => import('./pages/SchedulePage'));

// Auth Lifecycle Pages
const VerifyEmailPage = lazy(() => import('./pages/auth/VerifyEmailPage'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage'));

function PageLoadingFallback() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center min-h-[60vh] gap-3">
      <div className="relative w-12 h-12">
        <div className="absolute inset-0 rounded-full border-2 border-cyan-500/20 animate-ping" />
        <div className="w-12 h-12 rounded-full border-2 border-transparent border-t-cyan-400 border-r-cyan-400 animate-spin" />
      </div>
      <span className="text-xs font-mono text-cyan-300 tracking-wider">
        ANALYTICS ENGINE INITIALIZING...
      </span>
    </div>
  );
}

function AppContent() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { saveCompletedSession } = useSync();
  const t = useT();
  const lowPower = useLowPowerMode();
  const isParent = user?.profile?.role === 'parent';
  const { predictions } = useCoachPredictions(isAuthenticated && !isParent);

  const isAppRoute = location.pathname.startsWith('/app') || location.pathname.startsWith('/org');
  const ambientAudio = useAmbientAudio();
  const { profileEpoch } = useStudentProfiles();

  // Local Settings & State
  const [settings, setSettings] = useState(() => loadSettings());
  const [privacyMode, setPrivacyMode] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDebugOpen, setIsDebugOpen] = useState(false);
  const [fps, setFps] = useState(60);
  const extension = useExtension();

  // Active Subject
  const [activeSubject, setActiveSubject] = useState(null);

  // Modals & Notifications
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [summaryData, setSummaryData] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const [showPhoneConsent, setShowPhoneConsent] = useState(false);

  // Module 9 Phone Detection Hook
  const phoneDetection = usePhoneDetection({
    enabled: Boolean(settings.phoneDetectionEnabled),
    sensitivity: settings.phoneSensitivity || 'medium',
    lowPowerMode: lowPower.isLowPowerMode,
  });

  const handleTogglePhoneDetection = (desiredState) => {
    const next = desiredState !== undefined ? desiredState : !settings.phoneDetectionEnabled;
    if (next && !settings.phoneConsentSeen) {
      setShowPhoneConsent(true);
    } else {
      handleUpdateSetting('phoneDetectionEnabled', next);
    }
  };

  const handleAcceptPhoneConsent = () => {
    handleUpdateSetting('phoneConsentSeen', true);
    handleUpdateSetting('phoneDetectionEnabled', true);
    setShowPhoneConsent(false);
  };

  const handleDeclinePhoneConsent = () => {
    handleUpdateSetting('phoneDetectionEnabled', false);
    setShowPhoneConsent(false);
  };

  // Module 5 Gamification & Pomodoro State
  const gamification = useGamification();
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [shareData, setShareData] = useState(null);
  const [rewardsModalData, setRewardsModalData] = useState(null);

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

  // Turn off camera when navigating away from app cockpit
  useEffect(() => {
    if (!isAppRoute && isCameraActive) {
      stopCamera();
    }
  }, [isAppRoute, isCameraActive, stopCamera]);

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
    targetFps: lowPower.isLowPowerMode ? 10 : null,
    phone: {
      state: phoneDetection.status?.state,
      confidence: phoneDetection.status?.confidence,
      isAllowed: phoneDetection.isAllowed,
      isDetectorActive: Boolean(settings.phoneDetectionEnabled) && phoneDetection.isReady,
      tracks: phoneDetection.tracks,
    },
    web: {
      category: extension.currentCategory,
      allowed: false,
    },
    onVideoFrame: phoneDetection.processFrame,
  });

  // 6. Session Recording & Crash Recovery Hook
  const {
    isRecording,
    start: startRecording,
    tick: tickRecording,
    recordEvent,
    recordBlink,
    setWebSummary,
    stop: stopRecording,
    recoverableDraft,
    recoverDraft,
    discardDraft,
  } = useSessionRecorder();

  // Event tracking references
  const prevBlinkCountRef = useRef(0);
  const prevYawningRef = useRef(false);
  const prevMicrosleepRef = useRef(false);
  const prevReadingModeRef = useRef(false);
  const prevAlertRef = useRef(null);
  const prevPhoneAllowedRef = useRef(phoneDetection.allowedMode);

  // Live recording updates during camera session
  useEffect(() => {
    if (isCameraActive && isRecording) {
      tickRecording(
        engineState.state,
        {
          perclos: engineState.perclos,
          ear: engineState.smoothedEAR,
          mar: engineState.mar,
        },
        {
          isDetectorActive: Boolean(settings.phoneDetectionEnabled) && phoneDetection.isReady,
          state: phoneDetection.status?.state,
          confidence: phoneDetection.status?.confidence,
          allowed: phoneDetection.isAllowed,
          modelVersion: phoneDetection.modelVersion,
        }
      );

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

  // Track phone allowed mode transitions
  useEffect(() => {
    if (isRecording && phoneDetection.allowedMode !== prevPhoneAllowedRef.current) {
      if (phoneDetection.allowedMode !== 'off') {
        recordEvent('phone_allowed_on', { mode: phoneDetection.allowedMode });
      } else {
        recordEvent('phone_allowed_off');
      }
      prevPhoneAllowedRef.current = phoneDetection.allowedMode;
    }
  }, [isRecording, phoneDetection.allowedMode, recordEvent]);

  // Track web off-task transitions and sync app state to companion extension
  const prevWebCatRef = useRef(extension.currentCategory);
  useEffect(() => {
    if (isRecording && extension.isConnected) {
      const prev = prevWebCatRef.current;
      const curr = extension.currentCategory;
      if (prev !== curr) {
        if (curr === 'offtask') {
          recordEvent('web_offtask_start', { category: 'offtask' });
        } else if (prev === 'offtask') {
          recordEvent('web_offtask_end', null);
        }
        prevWebCatRef.current = curr;
      }
      extensionBridge.updateAppState(engineState.state);
    }
  }, [isRecording, extension.isConnected, extension.currentCategory, engineState.state, recordEvent]);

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

  // Settings handlers
  const handleUpdateSetting = (key, val) => {
    const updated = { ...settings, [key]: val };
    setSettings(updated);
    saveSettings(updated);
  };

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

  // Pomodoro Engine & Session Linking
  const pomodoro = usePomodoro({
    settings,
    onStartFocusBlock: ({ runId, blockIndex, plannedSeconds }) => {
      resetSession();
      prevBlinkCountRef.current = 0;
      prevYawningRef.current = false;
      prevMicrosleepRef.current = false;
      startAlertSession();
      startRecording(activeSubject);
      if (extension.isConnected) {
        extensionBridge.startSession('session-' + Date.now(), []);
        recordEvent('extension_connected', { version: extension.version });
      }
    },
    onEndFocusBlock: async ({ runId, blockIndex, plannedSeconds, endedEarly, breaksTaken }) => {
      stopAlertSession();
      if (extension.isConnected) {
        const webSummary = await extensionBridge.endSession();
        if (webSummary) {
          setWebSummary(webSummary);
        }
      }
      const result = await stopRecording();
      if (result && result.isEligible) {
        const activeTask = getActiveTaskFromStorage();
        const { payload, isGuest, rewards } = await saveCompletedSession(result.data, {
          subjectId: activeSubject?.id || activeTask?.subject || undefined,
          taskId: activeTask?.id || undefined,
          sensitivity: settings.sensitivity,
          gentleMode: settings.gentleMode,
          calibrated: Boolean(profile?.isCalibrated),
          pomodoroRunId: runId,
          pomodoroIndex: blockIndex,
          plannedSeconds,
          endedEarly,
          breaksTaken,
          notes: '',
        });
        if (rewards) {
          gamification.applyRewards(rewards);
          setRewardsModalData({ rewards, sessionData: payload });
        }
        setSummaryData({ ...payload, subject: activeSubject, isGuest, rewards });
      }
    },
    onCameraPause: () => {
      stopCamera();
    },
    onCameraResume: async () => {
      unlockAudio();
      await startCamera();
    },
  });

  // Smart Break Monitoring
  useEffect(() => {
    if (pomodoro.isFocus) {
      pomodoro.checkSmartBreak(engineState.fatigueLevel, 0);
    }
  }, [engineState.fatigueLevel, pomodoro.isFocus, pomodoro.checkSmartBreak]);

  // Module 15 Ambient Sounds Focus & Break Sync
  useEffect(() => {
    ambientAudio.syncFocusSessionState({
      isSessionActive: isCameraActive,
      isBreak: pomodoro.isBreak,
    });
  }, [isCameraActive, pomodoro.isBreak]);

  // Start Live Session
  const handleStartSession = async () => {
    unlockAudio();
    if (pomodoro.mode === 'pomodoro') {
      await pomodoro.startRun();
    } else {
      const success = await startCamera();
      if (success) {
        resetSession();
        prevBlinkCountRef.current = 0;
        prevYawningRef.current = false;
        prevMicrosleepRef.current = false;
        startAlertSession();
        startRecording(activeSubject);
        if (extension.isConnected) {
          extensionBridge.startSession('session-' + Date.now(), []);
          recordEvent('extension_connected', { version: extension.version });
        }
      }
    }
  };

  // Stop Live Session & Record
  const handleStopSession = async () => {
    if (pomodoro.mode === 'pomodoro') {
      await pomodoro.stopRun();
    } else {
      stopCamera();
      stopAlertSession();

      if (extension.isConnected) {
        const webSummary = await extensionBridge.endSession();
        if (webSummary) {
          setWebSummary(webSummary);
        }
      }

      const result = await stopRecording();
      if (result && result.isEligible) {
        const activeTask = getActiveTaskFromStorage();
        const { payload, isGuest, rewards } = await saveCompletedSession(result.data, {
          subjectId: activeSubject?.id || activeTask?.subject || undefined,
          taskId: activeTask?.id || undefined,
          sensitivity: settings.sensitivity,
          gentleMode: settings.gentleMode,
          calibrated: Boolean(profile?.isCalibrated),
          notes: '',
        });
        if (rewards) {
          gamification.applyRewards(rewards);
          setRewardsModalData({ rewards, sessionData: payload });
        }
        setSummaryData({ ...payload, subject: activeSubject, isGuest, rewards });
      } else {
        setToastMessage('সেশনটি ৩০ সেকেন্ডের কম হওয়ায় সেভ করা হয়নি।');
        setTimeout(() => setToastMessage(''), 3500);
      }
    }
  };

  // Draft Recovery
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

  // Open Calibration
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

  return (
    <div
      onClick={lowPower.isDimmed ? lowPower.wakeScreen : undefined}
      className={`relative min-h-screen text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200 pb-16 md:pb-0 ${lowPower.isLowPowerMode ? 'oled-mode' : ''
        } ${lowPower.isDimmed ? 'oled-dimmed' : ''}`}
    >
      {/* Background Atmosphere FX */}
      <BackgroundFX state={isCameraActive ? engineState.state : ATTENTION_STATES.IDLE} />

      {/* Multi-Level Alert Overlay */}
      <AlertOverlay
        alert={activeAlert}
        onDismiss={dismissAlert}
        metrics={engineState}
        sensitivity={settings.sensitivity}
        readingMode={settings.readingMode}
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
        onTogglePhone={handleTogglePhoneDetection}
      />

      {/* Phone Detection Consent Dialog */}
      {showPhoneConsent && (
        <PhoneConsentDialog
          onAccept={handleAcceptPhoneConsent}
          onDecline={handleDeclinePhoneConsent}
          lang={settings.language || 'bn'}
        />
      )}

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

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        defaultMode={authMode}
      />

      {/* History Modal */}
      <HistoryList
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
      />

      {/* Session Summary Modal */}
      {summaryData && (
        <SessionSummary
          sessionData={summaryData}
          onClose={() => setSummaryData(null)}
          onOpenShareCard={() => {
            setShareData({
              period: 'session',
              focusScore: summaryData.focus_score || Math.round(((summaryData.focused_seconds || 0) + (summaryData.reading_seconds || 0)) / Math.max(1, summaryData.duration_seconds || 1) * 100),
              durationSeconds: summaryData.duration_seconds || 1500,
              streak: gamification.stats.current_streak,
              level: gamification.stats.level,
              studentName: profile?.displayName || user?.email?.split('@')[0] || 'Learner',
            });
            setIsShareOpen(true);
          }}
          onSaveNotes={(notes) => {
            setSummaryData((prev) => ({ ...prev, notes }));
          }}
        />
      )}

      {/* Rewards Celebration Modal */}
      <RewardsModal
        isOpen={Boolean(rewardsModalData)}
        rewards={rewardsModalData?.rewards}
        sessionData={rewardsModalData?.sessionData}
        onClose={() => setRewardsModalData(null)}
        onOpenShareCard={() => {
          setShareData({
            period: 'session',
            focusScore: rewardsModalData?.sessionData?.focus_score || 88,
            durationSeconds: rewardsModalData?.sessionData?.duration_seconds || 1500,
            streak: gamification.stats.current_streak,
            level: gamification.stats.level,
            studentName: profile?.displayName || user?.email?.split('@')[0] || 'Learner',
          });
          setIsShareOpen(true);
        }}
        language={settings.language || 'bn'}
      />

      {/* Social Share Card Dialog */}
      <ShareDialog
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        initialData={shareData || {}}
        language={settings.language || 'bn'}
      />

      {/* Top Header & Navigation - Only on App Cockpit Routes */}
      {isAppRoute && (
        <>
          <header className="relative z-20 border-b border-cyan-500/15 bg-navy-950/60 backdrop-blur-xl sticky top-0 px-4 lg:px-8 py-3">
            <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
              {/* Logo & Navigation Links */}
              <div className="flex items-center gap-6">
                <NavLink to="/" className="flex items-center gap-3 group" title="Return to Landing Page">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 via-violet-500 to-emerald-400 p-[1.5px] shadow-[0_0_15px_rgba(34,211,238,0.4)] group-hover:scale-105 transition-transform">
                    <div className="w-full h-full bg-[#070b18] rounded-[10px] flex items-center justify-center">
                      <svg className="w-5 h-5 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h1 className="font-heading text-lg font-extrabold tracking-wider bg-gradient-to-r from-cyan-400 via-teal-300 to-violet-400 bg-clip-text text-transparent">
                        FocusMate AI
                      </h1>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300">
                        COCKPIT
                      </span>
                      {profile?.isCalibrated && (
                        <span className="hidden sm:inline-block text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
                          CALIBRATED
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 hidden xl:block">
                      Your AI study mate that keeps you awake and focused.
                    </p>
                  </div>
                </NavLink>

                {/* Desktop Navigation Links */}
                <nav className="hidden md:flex items-center gap-1 bg-slate-900/80 p-1 rounded-xl border border-slate-800">
                  <NavLink
                    to="/app"
                    end
                    className={({ isActive }) =>
                      `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${isActive
                        ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.4)]'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                      }`
                    }
                  >
                    <span>🎥</span>
                    <span>লাইভ স্টাডি</span>
                  </NavLink>

                  <NavLink
                    to="/app/dashboard"
                    className={({ isActive }) =>
                      `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${isActive
                        ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.4)]'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                      }`
                    }
                  >
                    <span>📊</span>
                    <span>ড্যাশবোর্ড</span>
                  </NavLink>

                  <NavLink
                    to="/app/achievements"
                    className={({ isActive }) =>
                      `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${isActive
                        ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.4)]'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                      }`
                    }
                  >
                    <span>🏆</span>
                    <span>অর্জন ও স্তর</span>
                  </NavLink>

                  <NavLink
                    to="/app/report"
                    className={({ isActive }) =>
                      `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${isActive
                        ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.4)]'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                      }`
                    }
                  >
                    <span>📑</span>
                    <span>সাপ্তাহিক রিপোর্ট</span>
                  </NavLink>

                  <NavLink
                    to="/app/coach"
                    className={({ isActive }) =>
                      `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${isActive
                        ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.4)]'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                      }`
                    }
                  >
                    <span>🧠</span>
                    <span>{t('nav.coach')}</span>
                  </NavLink>

                  <NavLink
                    to="/app/tasks"
                    className={({ isActive }) =>
                      `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${isActive
                        ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.4)]'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                      }`
                    }
                  >
                    <span>📋</span>
                    <span>টাস্ক প্ল্যানার</span>
                  </NavLink>

                  <NavLink
                    to="/app/schedule"
                    className={({ isActive }) =>
                      `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${isActive
                        ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.4)]'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                      }`
                    }
                  >
                    <span>📅</span>
                    <span>শিডিউল</span>
                  </NavLink>
                </nav>
              </div>

              {/* Right Badges & Controls */}
              <div className="flex items-center gap-2.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => ambientAudio.setIsPanelOpen(true)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono border transition ${
                    ambientAudio.isPlaying
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.25)]'
                      : 'bg-slate-900/80 border-slate-700 text-slate-300 hover:border-cyan-500/40'
                  }`}
                  title="Ambient Sounds Engine"
                >
                  <span>🎧</span>
                  <span className="hidden sm:inline">{ambientAudio.isPlaying ? 'Playing' : 'Sounds'}</span>
                </button>

                <XPBar stats={gamification.stats} showStreak={settings.showStreakOnHeader !== false} />

                <ProfileSwitcher />

                <SyncBadge
                  onOpenAuth={() => {
                    setAuthMode('login');
                    setIsAuthOpen(true);
                  }}
                />

                <AccountMenu
                  onOpenAuth={(m) => {
                    setAuthMode(m);
                    setIsAuthOpen(true);
                  }}
                  onOpenHistory={() => setIsHistoryOpen(true)}
                />

                <div
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono border ${backendStatus.connected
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
                    className={`w-2 h-2 rounded-full ${backendStatus.connected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'
                      }`}
                  />
                  <span className="hidden sm:inline">{backendStatus.connected ? 'Backend OK' : 'Offline'}</span>
                </div>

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

          <EmailVerificationBanner />
        </>
      )}

      {/* Page Routing */}
      <Routes key={profileEpoch}>
        {/* Public Landing & Marketing */}
        <Route
          path="/"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <LandingPage />
            </Suspense>
          }
        />

        {/* Public Legal & Transparency Pages */}
        <Route
          path="/privacy"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <PrivacyPage />
            </Suspense>
          }
        />
        <Route
          path="/terms"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <TermsPage />
            </Suspense>
          }
        />
        <Route
          path="/safety"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <SafetyPage />
            </Suspense>
          }
        />
        <Route
          path="/about"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <AboutPage />
            </Suspense>
          }
        />
        <Route
          path="/contact"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <ContactPage />
            </Suspense>
          }
        />
        <Route
          path="/open-source"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <OpenSourceCreditsPage />
            </Suspense>
          }
        />
        <Route
          path="/pricing"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <PricingPage />
            </Suspense>
          }
        />
        <Route
          path="/refund-policy"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <RefundPolicyPage />
            </Suspense>
          }
        />
        <Route
          path="/pricing-terms"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <PricingTermsPage />
            </Suspense>
          }
        />

        {/* Auth Verification & Reset Pages */}
        <Route
          path="/verify-email"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <VerifyEmailPage />
            </Suspense>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <ForgotPasswordPage />
            </Suspense>
          }
        />
        <Route
          path="/reset-password"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <ResetPasswordPage />
            </Suspense>
          }
        />

        {/* App Cockpit Routes */}
        <Route
          path="/app"
          element={
            <LivePage
              videoRef={videoRef}
              canvasRef={canvasRef}
              isCameraActive={isCameraActive}
              onStartSession={handleStartSession}
              onStopSession={handleStopSession}
              resetSession={resetSession}
              activeSubject={activeSubject}
              setActiveSubject={setActiveSubject}
              privacyMode={privacyMode}
              setPrivacyMode={setPrivacyMode}
              settings={settings}
              handleUpdateSetting={handleUpdateSetting}
              engineState={engineState}
              profile={profile}
              handleOpenCalibration={handleOpenCalibration}
              setIsSettingsOpen={setIsSettingsOpen}
              isModelLoading={isModelLoading}
              isModelReady={isModelReady}
              modelError={modelError}
              delegateUsed={delegateUsed}
              recoverableDraft={recoverableDraft}
              handleRecoverDraft={handleRecoverDraft}
              discardDraft={discardDraft}
              pomodoroState={pomodoro}
              onStartPomodoro={pomodoro.startRun}
              onStopPomodoro={pomodoro.stopRun}
              onEndEarly={pomodoro.endEarly}
              onSkipBreak={pomodoro.skipBreak}
              onExtendBreak={pomodoro.extendBreak}
              onDismissSmartBreak={pomodoro.dismissSmartBreak}
              lowPower={lowPower}
              predictions={predictions}
              extension={extension}
              onApplyAdaptivePomodoro={(mins) => {
                try {
                  localStorage.setItem('focusmate_pomodoro_work_duration', String(mins));
                } catch { }
              }}
              phoneDetection={phoneDetection}
              onTogglePhone={handleTogglePhoneDetection}
            />
          }
        />

        {import.meta.env.DEV && LabPhonePage && (
          <Route
            path="/app/lab/phone"
            element={
              <Suspense fallback={<PageLoadingFallback />}>
                <LabPhonePage />
              </Suspense>
            }
          />
        )}

        <Route
          path="/app/dashboard"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <DashboardPage />
            </Suspense>
          }
        />

        <Route
          path="/app/achievements"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <AchievementsPage />
            </Suspense>
          }
        />

        <Route
          path="/app/sessions/:id"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <SessionDetailPage />
            </Suspense>
          }
        />

        <Route
          path="/app/dashboard/session/:id"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <SessionDetailPage />
            </Suspense>
          }
        />

        <Route
          path="/app/report"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <WeeklyReportPage />
            </Suspense>
          }
        />

        <Route
          path="/app/coach"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <CoachPage />
            </Suspense>
          }
        />

        {/* Module 11 Billing & Payment Routes */}
        <Route
          path="/app/upgrade"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <UpgradePage />
            </Suspense>
          }
        />
        <Route
          path="/app/billing"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <BillingPage />
            </Suspense>
          }
        />
        <Route
          path="/app/billing/return"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <BillingReturnPage />
            </Suspense>
          }
        />
        <Route
          path="/app/billing/receipts/:id"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <ReceiptDetailPage />
            </Suspense>
          }
        />
        {MockGatewayPage && (
          <Route
            path="/mock-gateway"
            element={
              <Suspense fallback={<PageLoadingFallback />}>
                <MockGatewayPage />
              </Suspense>
            }
          />
        )}

        {/* Module 12 Organization & Classroom Routes */}
        <Route
          path="/org"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <OrgDashboardPage />
            </Suspense>
          }
        />
        <Route
          path="/org/:orgId/members"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <OrgMembersPage />
            </Suspense>
          }
        />
        <Route
          path="/org/:orgId/seats"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <OrgSeatsPage />
            </Suspense>
          }
        />
        <Route
          path="/org/classes/:classId"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <ClassroomDetailPage />
            </Suspense>
          }
        />
        <Route
          path="/app/classes"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <ClassroomListPage />
            </Suspense>
          }
        />
        <Route
          path="/app/classes/:classId"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <ClassroomStudentPage />
            </Suspense>
          }
        />

        {/* Module 13 Smart Task Planner Route */}
        <Route
          path="/app/tasks"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <TasksPage />
            </Suspense>
          }
        />

        {/* Module 14 Smart Scheduling & Calendar Route */}
        <Route
          path="/app/schedule"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <SchedulePage />
            </Suspense>
          }
        />

        {/* Legacy redirects */}
        <Route path="/dashboard" element={<Navigate to="/app/dashboard" replace />} />
        <Route path="/achievements" element={<Navigate to="/app/achievements" replace />} />
        <Route path="/report" element={<Navigate to="/app/report" replace />} />
        <Route path="/coach" element={<Navigate to="/app/coach" replace />} />
        <Route path="/sessions/:id" element={<Navigate to="/app/dashboard" replace />} />

        {/* 404 Wildcard */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* Cyber Footer - Only on App Cockpit Routes */}
      {isAppRoute && (
        <footer className="relative z-20 border-t border-cyan-500/10 py-4 px-6 text-center text-xs font-mono text-slate-400 bg-navy-950/40 backdrop-blur-md">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>FocusMate AI • Module 8 Production Ready</span>
            <span className="text-cyan-400/80">
              Privacy Guaranteed: Zero video or biometric data transmitted to servers
            </span>
            <span>Port 5173 (Vite) ↔ Port 8000 (Django)</span>
          </div>
        </footer>
      )}

      {/* Mobile Bottom Tab Bar (fixed bottom for screens < 768px, only on App Cockpit) */}
      {isAppRoute && (
        <div className="bottom-tabs fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 backdrop-blur-xl border-t border-slate-800 md:hidden py-2 px-6 flex items-center justify-around shadow-2xl">
          <NavLink
            to="/app"
            end
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 text-[11px] font-mono transition-colors ${isActive ? 'text-cyan-400 font-bold' : 'text-slate-400 hover:text-slate-200'
              }`
            }
          >
            <span className="text-base">🎥</span>
            <span>লাইভ</span>
          </NavLink>

          <NavLink
            to="/app/dashboard"
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 text-[11px] font-mono transition-colors ${isActive ? 'text-cyan-400 font-bold' : 'text-slate-400 hover:text-slate-200'
              }`
            }
          >
            <span className="text-base">📊</span>
            <span>ড্যাশবোর্ড</span>
          </NavLink>

          <NavLink
            to="/app/achievements"
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 text-[11px] font-mono transition-colors ${isActive ? 'text-cyan-400 font-bold' : 'text-slate-400 hover:text-slate-200'
              }`
            }
          >
            <span className="text-base">🏆</span>
            <span>অর্জন</span>
          </NavLink>

          <NavLink
            to="/app/report"
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 text-[11px] font-mono transition-colors ${isActive ? 'text-cyan-400 font-bold' : 'text-slate-400 hover:text-slate-200'
              }`
            }
          >
            <span className="text-base">📑</span>
            <span>রিপোর্ট</span>
          </NavLink>

          <NavLink
            to="/app/coach"
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 text-[11px] font-mono transition-colors ${isActive ? 'text-cyan-400 font-bold' : 'text-slate-400 hover:text-slate-200'
              }`
            }
          >
            <span className="text-base">🧠</span>
            <span>{t('nav.coach')}</span>
          </NavLink>
        </div>
      )}
      {/* PWA Manager (Update deferral during active study & Install prompt) */}
      <PwaManager isSessionActive={isCameraActive} />
      <AmbientSoundsPanel />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ProfileProvider>
        <ThemeProvider>
          <AmbientAudioProvider>
            <AppContent />
          </AmbientAudioProvider>
        </ThemeProvider>
      </ProfileProvider>
    </BrowserRouter>
  );
}
