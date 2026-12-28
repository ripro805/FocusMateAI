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
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import {
  Video,
  BarChart3,
  CheckSquare,
  CalendarDays,
  BrainCircuit,
  Trophy,
  FileBarChart2,
  Headphones,
  Flame,
  SlidersHorizontal,
} from 'lucide-react';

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
import { useI18n, useT } from './i18n/I18nContext';
import { FocusMateLogo } from './components/FocusMateLogo';
import WelcomeAuthScreen from './components/WelcomeAuthScreen';
import FocusWelcomeSplash from './components/FocusWelcomeSplash';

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
const DpaPage = lazy(() => import('./pages/legal/DpaPage'));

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
  const { isAuthenticated, user, isLoading: authLoading } = useAuth();
  const { saveCompletedSession } = useSync();
  const { locale, setLocale } = useI18n();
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
      bookDetected: phoneDetection.isReady ? phoneDetection.bookDetected : null,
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
    if (key === 'language' && (val === 'bn' || val === 'en')) {
      setLocale(val);
    }
  };

  useEffect(() => {
    if (locale && settings.language !== locale) {
      const updated = { ...settings, language: locale };
      setSettings(updated);
      saveSettings(updated);
    }
  }, [locale]);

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

  if (isAppRoute && !authLoading && !isAuthenticated) {
    return (
      <>
        <FocusWelcomeSplash />
        <WelcomeAuthScreen onLanguageChange={(l) => handleUpdateSetting('language', l)} />
      </>
    );
  }

  return (
    <div
      onClick={lowPower.isDimmed ? lowPower.wakeScreen : undefined}
      className={`relative min-h-screen text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200 pb-16 md:pb-0 ${lowPower.isLowPowerMode ? 'oled-mode' : ''
        } ${lowPower.isDimmed ? 'oled-dimmed' : ''}`}
    >
      <FocusWelcomeSplash />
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
        language={locale}
      />

      {/* Social Share Card Dialog */}
      <ShareDialog
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        initialData={shareData || {}}
        language={locale}
      />

      {/* Top Header & Navigation - Only on App Cockpit Routes */}
      {isAppRoute && (
        <>
          <header className="relative z-20 border-b border-cyan-500/15 bg-navy-950/80 backdrop-blur-xl sticky top-0 px-3 lg:px-6 py-2">
            <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-2">
              {/* Left: Logo */}
              <NavLink to="/" className="group shrink-0" title={locale === 'bn' ? 'হোম পেজ' : 'Return to Home'}>
                <FocusMateLogo size="sm" layoutId="focusmate-brand-logo" />
              </NavLink>

              {/* Center: Interactive Sliding-Pill Navigation */}
              <nav className="hidden lg:flex items-center gap-0.5 bg-slate-900/85 p-1 rounded-xl border border-slate-800/90 overflow-x-auto">
                {[
                  { to: '/app', end: true, Icon: Video, label: t('nav.live') },
                  { to: '/app/dashboard', Icon: BarChart3, label: t('nav.dashboard') },
                  { to: '/app/tasks', Icon: CheckSquare, label: t('nav.tasks') },
                  { to: '/app/schedule', Icon: CalendarDays, label: t('nav.schedule') },
                  { to: '/app/coach', Icon: BrainCircuit, label: t('nav.coach') },
                  { to: '/app/achievements', Icon: Trophy, label: t('nav.achievements') },
                  { to: '/app/report', Icon: FileBarChart2, label: t('nav.report') },
                ].map(({ to, end, Icon, label }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      `group relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs whitespace-nowrap transition-colors ${
                        isActive ? 'text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-100'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span
                            layoutId="cockpit-active-tab"
                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                            className="absolute inset-0 rounded-lg bg-gradient-to-r from-cyan-400 to-blue-500 shadow-[0_0_14px_rgba(34,211,238,0.35)]"
                          />
                        )}
                        <Icon className={`relative z-10 w-3.5 h-3.5 transition-transform duration-200 group-hover:scale-110 ${isActive ? 'text-slate-950 stroke-[2.4]' : 'text-cyan-400/80'}`} />
                        <span className="relative z-10">{label}</span>
                      </>
                    )}
                  </NavLink>
                ))}
              </nav>

              {/* Right: Sleek Single-Row Interactive Utilities */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => ambientAudio.setIsPanelOpen(true)}
                  className={`group flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs border transition hover:scale-105 ${
                    ambientAudio.isPlaying
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.28)]'
                      : 'bg-slate-900/80 border-slate-700/80 text-slate-300 hover:border-cyan-500/40'
                  }`}
                  title={t('nav.sounds')}
                >
                  <Headphones className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition-transform" />
                  {ambientAudio.isPlaying && (
                    <span className="flex items-end gap-0.5 h-3" aria-hidden="true">
                      <span className="w-0.5 bg-cyan-400 animate-pulse h-2" />
                      <span className="w-0.5 bg-cyan-300 animate-pulse h-3" />
                      <span className="w-0.5 bg-cyan-400 animate-pulse h-1.5" />
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleUpdateSetting('language', locale === 'bn' ? 'en' : 'bn')}
                  className="px-2 py-1.5 rounded-lg bg-slate-900/80 border border-slate-700/80 hover:border-cyan-400 text-[11px] font-mono text-cyan-300 transition hover:scale-105"
                  title="Switch Language (বাংলা / English)"
                >
                  {locale === 'bn' ? 'EN' : 'বাং'}
                </button>

                <NavLink
                  to="/app/achievements"
                  className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900/80 border border-slate-700/80 hover:border-cyan-400/50 text-xs font-mono transition hover:scale-105"
                  title={`${gamification.stats?.total_xp || 0} XP`}
                >
                  <span className="text-cyan-300 font-bold">Lv.{gamification.stats?.level || 1}</span>
                  <span className="text-slate-600">·</span>
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-amber-300">{gamification.stats?.current_streak || 0}d</span>
                </NavLink>

                <ProfileSwitcher />

                <AccountMenu
                  onOpenAuth={(m) => {
                    setAuthMode(m);
                    setIsAuthOpen(true);
                  }}
                  onOpenHistory={() => setIsHistoryOpen(true)}
                />

                {!backendStatus.connected && (
                  <span
                    className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse"
                    title={`Backend offline (${backendStatus.error || 'Cannot reach server'})`}
                  />
                )}

                <button
                  onClick={() => setIsSettingsOpen(true)}
                  className="p-1.5 rounded-lg bg-slate-900/80 border border-slate-700/80 hover:border-cyan-400 text-slate-300 hover:text-cyan-300 transition group"
                  title={t('nav.settings')}
                >
                  <SlidersHorizontal className="w-4 h-4 group-hover:rotate-90 transition-transform duration-300" />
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
        <Route
          path="/dpa"
          element={
            <Suspense fallback={<PageLoadingFallback />}>
              <DpaPage />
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

      {/* Clean Footer - Only on App Cockpit Routes */}
      {isAppRoute && (
        <footer className="relative z-20 border-t border-cyan-500/10 py-3 px-6 text-center text-xs text-slate-400 bg-navy-950/40 backdrop-blur-md">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>FocusMate AI</span>
            <span className="text-cyan-400/80">
              {locale === 'bn'
                ? '১০০% অন-ডিভাইস প্রাইভেসি: কোনো ভিডিও বা বায়োমেট্রিক ডেটা সার্ভারে পাঠানো হয় না'
                : 'Privacy Guaranteed: Zero video or biometric data transmitted to servers'}
            </span>
          </div>
        </footer>
      )}

      {/* Mobile Bottom Tab Bar (fixed bottom for screens < 768px, only on App Cockpit) */}
      {isAppRoute && (
        <div className="bottom-tabs fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 backdrop-blur-xl border-t border-slate-800 md:hidden py-2 px-4 flex items-center justify-around shadow-2xl">
          {[
            { to: '/app', end: true, Icon: Video, label: t('nav.live') },
            { to: '/app/dashboard', Icon: BarChart3, label: t('nav.dashboard') },
            { to: '/app/tasks', Icon: CheckSquare, label: t('nav.tasks') },
            { to: '/app/schedule', Icon: CalendarDays, label: t('nav.schedule') },
            { to: '/app/coach', Icon: BrainCircuit, label: t('nav.coach') },
          ].map(({ to, end, Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 text-[11px] font-medium transition-colors ${
                  isActive ? 'text-cyan-400 font-bold' : 'text-slate-400 hover:text-slate-200'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </NavLink>
          ))}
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
            <LayoutGroup>
              <AppContent />
            </LayoutGroup>
          </AmbientAudioProvider>
        </ThemeProvider>
      </ProfileProvider>
    </BrowserRouter>
  );
}
