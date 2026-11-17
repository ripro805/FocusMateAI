/**
 * FocusMate AI - usePomodoro Hook
 * Manages Pomodoro timer state, phase transitions, camera hardware pause/resume,
 * procedural chimes, screen wake lock, document title countdown, and smart break detection.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { PomodoroEngine, POMODORO_PHASES } from '../lib/pomodoro/engine.js';
import { playBreakStartChime, playFocusStartChime } from '../lib/pomodoro/chime.js';
import { requestWakeLock, releaseWakeLock } from '../lib/wakeLock.js';
import { updateTitleTimer, restoreTitleTimer } from '../lib/titleTimer.js';

export function usePomodoro({
  settings = {},
  onStartFocusBlock,
  onEndFocusBlock,
  onCameraPause,
  onCameraResume,
} = {}) {
  const [mode, setMode] = useState('pomodoro'); // 'free' | 'pomodoro'
  const [presetKey, setPresetKey] = useState(() => settings.pomodoroPreset || 'classic');
  const [customConfig, setCustomConfig] = useState(() => settings.pomodoroCustom || null);

  const engineRef = useRef(null);
  if (!engineRef.current) {
    engineRef.current = new PomodoroEngine({
      preset: presetKey,
      customConfig,
    });
  }

  // Reactive UI state
  const [phase, setPhase] = useState(POMODORO_PHASES.IDLE);
  const [runId, setRunId] = useState(null);
  const [blockIndex, setBlockIndex] = useState(1);
  const [completedBlocksCount, setCompletedBlocksCount] = useState(0);
  const [breaksTakenCount, setBreaksTakenCount] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [progress, setProgress] = useState(0);
  const [breakExtensionsCount, setBreakExtensionsCount] = useState(0);

  // Smart break suggestion state
  const [smartBreakSuggested, setSmartBreakSuggested] = useState(false);
  const [smartBreakReason, setSmartBreakReason] = useState('');
  const lastSuggestedBlockRef = useRef(0);

  // Sync preset changes
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.presetKey = presetKey;
      engineRef.current.customConfig = customConfig;
    }
  }, [presetKey, customConfig]);

  // Request browser notification permission if supported
  const requestNotificationPermission = useCallback(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }
    }
  }, []);

  const sendNotification = useCallback((title, body) => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, {
          body,
          icon: '/favicon.ico',
        });
      } catch {
        // Notification failed or denied
      }
    }
  }, []);

  // Update snapshot from engine
  const syncFromEngine = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    setPhase(engine.phase);
    setRunId(engine.runId);
    setBlockIndex(engine.blockIndex);
    setCompletedBlocksCount(engine.completedBlocksCount);
    setBreaksTakenCount(engine.breaksTakenCount);
    setRemainingSeconds(engine.getRemainingSeconds());
    setElapsedSeconds(engine.getElapsedSeconds());
    setProgress(engine.getProgress());
    setBreakExtensionsCount(engine.breakExtensionsCount);
  }, []);

  // Timer interval to keep ticks updated and detect phase expiry
  useEffect(() => {
    if (phase === POMODORO_PHASES.IDLE) {
      restoreTitleTimer();
      releaseWakeLock();
      return;
    }

    // Wake lock during focus
    if (phase === POMODORO_PHASES.FOCUS && settings.keepScreenAwake !== false) {
      requestWakeLock();
    } else {
      releaseWakeLock();
    }

    const interval = setInterval(() => {
      const engine = engineRef.current;
      if (!engine) return;

      const rem = engine.getRemainingSeconds();
      setRemainingSeconds(rem);
      setElapsedSeconds(engine.getElapsedSeconds());
      setProgress(engine.getProgress());

      // Update browser tab title
      const isBreak = phase === POMODORO_PHASES.SHORT_BREAK || phase === POMODORO_PHASES.LONG_BREAK;
      const emoji = isBreak ? '☕' : '🍅';
      const label = isBreak ? 'Break' : `Focus #${engine.blockIndex}`;
      updateTitleTimer(rem, emoji, label);

      // Check phase expiry
      if (engine.isPhaseExpired()) {
        if (engine.phase === POMODORO_PHASES.FOCUS) {
          // Focus finished -> Transition to Break
          handleFocusCompleted();
        } else if (
          engine.phase === POMODORO_PHASES.SHORT_BREAK ||
          engine.phase === POMODORO_PHASES.LONG_BREAK
        ) {
          // Break finished -> Transition to Focus
          handleBreakCompleted();
        }
      }
    }, 250);

    return () => clearInterval(interval);
  }, [phase, settings.keepScreenAwake]);

  // Phase transition: Focus Finished -> Break Start
  const handleFocusCompleted = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine || engine.phase !== POMODORO_PHASES.FOCUS) return;

    // 1. Release camera hardware
    if (onCameraPause) {
      onCameraPause();
    }

    // 2. Play break chime
    if (settings.pomodoroBreakChime !== false) {
      playBreakStartChime(true);
    }

    // 3. Notify user
    sendNotification('Focus Block Complete! ☕', 'Time to rest your eyes and take a breather.');

    // 4. Save completed focus session block
    const finishedBlockIndex = engine.blockIndex;
    const currentRunId = engine.runId;
    const plannedSec = engine.plannedSeconds;

    engine.completeBlock();
    syncFromEngine();

    if (onEndFocusBlock) {
      await onEndFocusBlock({
        runId: currentRunId,
        blockIndex: finishedBlockIndex,
        plannedSeconds: plannedSec,
        endedEarly: false,
        breaksTaken: engine.breaksTakenCount,
      });
    }
  }, [onCameraPause, settings.pomodoroBreakChime, sendNotification, onEndFocusBlock, syncFromEngine]);

  // Phase transition: Break Finished -> Next Focus Start
  const handleBreakCompleted = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;

    // Play focus chime
    playFocusStartChime(true);

    sendNotification('Break Finished! 🍅', 'Ready to focus on your next study block?');

    engine.blockIndex += 1;
    engine.startFocus();
    syncFromEngine();

    // Resume camera and start recording new session block
    if (onCameraResume) {
      await onCameraResume();
    }
    if (onStartFocusBlock) {
      onStartFocusBlock({
        runId: engine.runId,
        blockIndex: engine.blockIndex,
        plannedSeconds: engine.plannedSeconds,
      });
    }
  }, [sendNotification, syncFromEngine, onCameraResume, onStartFocusBlock]);

  // Start new Pomodoro Run
  const startRun = useCallback(async () => {
    requestNotificationPermission();
    const engine = engineRef.current;
    if (!engine) return;

    engine.startRun();
    syncFromEngine();
    setSmartBreakSuggested(false);

    if (onCameraResume) {
      await onCameraResume();
    }
    if (onStartFocusBlock) {
      onStartFocusBlock({
        runId: engine.runId,
        blockIndex: engine.blockIndex,
        plannedSeconds: engine.plannedSeconds,
      });
    }
  }, [requestNotificationPermission, syncFromEngine, onCameraResume, onStartFocusBlock]);

  // Stop Run entirely
  const stopRun = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine || engine.phase === POMODORO_PHASES.IDLE) return;

    const wasInFocus = engine.phase === POMODORO_PHASES.FOCUS;
    const currentRunId = engine.runId;
    const currentBlockIndex = engine.blockIndex;
    const plannedSec = engine.plannedSeconds;
    const breaksCount = engine.breaksTakenCount;

    engine.stopRun();
    syncFromEngine();
    restoreTitleTimer();
    releaseWakeLock();
    setSmartBreakSuggested(false);

    if (onCameraPause) {
      onCameraPause();
    }

    if (wasInFocus && onEndFocusBlock) {
      await onEndFocusBlock({
        runId: currentRunId,
        blockIndex: currentBlockIndex,
        plannedSeconds: plannedSec,
        endedEarly: true,
        breaksTaken: breaksCount,
      });
    }
  }, [syncFromEngine, onCameraPause, onEndFocusBlock]);

  // End Focus Early (saves current session block and moves to break)
  const endEarly = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine || engine.phase !== POMODORO_PHASES.FOCUS) return;

    if (onCameraPause) {
      onCameraPause();
    }

    if (settings.pomodoroBreakChime !== false) {
      playBreakStartChime(true);
    }

    const currentRunId = engine.runId;
    const currentBlockIndex = engine.blockIndex;
    const plannedSec = engine.plannedSeconds;

    engine.endEarly();
    syncFromEngine();
    setSmartBreakSuggested(false);

    if (onEndFocusBlock) {
      await onEndFocusBlock({
        runId: currentRunId,
        blockIndex: currentBlockIndex,
        plannedSeconds: plannedSec,
        endedEarly: true,
        breaksTaken: engine.breaksTakenCount,
      });
    }
  }, [onCameraPause, settings.pomodoroBreakChime, syncFromEngine, onEndFocusBlock]);

  // Skip Break and proceed to next Focus block immediately
  const skipBreak = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine || (engine.phase !== POMODORO_PHASES.SHORT_BREAK && engine.phase !== POMODORO_PHASES.LONG_BREAK)) {
      return;
    }

    engine.skipBreak();
    syncFromEngine();

    playFocusStartChime(true);

    if (onCameraResume) {
      await onCameraResume();
    }
    if (onStartFocusBlock) {
      onStartFocusBlock({
        runId: engine.runId,
        blockIndex: engine.blockIndex,
        plannedSeconds: engine.plannedSeconds,
      });
    }
  }, [syncFromEngine, onCameraResume, onStartFocusBlock]);

  // Extend Break by 2 minutes
  const extendBreak = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return false;
    const success = engine.extendBreak(2);
    if (success) {
      syncFromEngine();
    }
    return success;
  }, [syncFromEngine]);

  // Smart Break Monitoring
  const checkSmartBreak = useCallback((fatigueLevel, recentL3Count = 0) => {
    if (phase !== POMODORO_PHASES.FOCUS) return;
    const engine = engineRef.current;
    if (!engine || lastSuggestedBlockRef.current === engine.blockIndex) return;

    if (fatigueLevel >= 3 || recentL3Count >= 2) {
      setSmartBreakSuggested(true);
      setSmartBreakReason(
        fatigueLevel >= 3
          ? 'উচ্চ ক্লান্তি শনাক্ত হয়েছে (Fatigue Level 3+)। চোখের সুরক্ষায় ৫ মিনিট বিরতি নিন।'
          : 'একাধিক তীব্র সতর্কতা এসেছে। একটু চোখ বন্ধ করে বিশ্রাম নিন।'
      );
      lastSuggestedBlockRef.current = engine.blockIndex;
    }
  }, [phase]);

  const dismissSmartBreak = useCallback(() => {
    setSmartBreakSuggested(false);
  }, []);

  return {
    mode,
    setMode,
    presetKey,
    setPresetKey,
    customConfig,
    setCustomConfig,
    phase,
    isIdle: phase === POMODORO_PHASES.IDLE,
    isFocus: phase === POMODORO_PHASES.FOCUS,
    isBreak: phase === POMODORO_PHASES.SHORT_BREAK || phase === POMODORO_PHASES.LONG_BREAK,
    isShortBreak: phase === POMODORO_PHASES.SHORT_BREAK,
    isLongBreak: phase === POMODORO_PHASES.LONG_BREAK,
    runId,
    blockIndex,
    completedBlocksCount,
    breaksTakenCount,
    remainingSeconds,
    elapsedSeconds,
    progress,
    breakExtensionsCount,
    startRun,
    stopRun,
    endEarly,
    skipBreak,
    extendBreak,
    smartBreakSuggested,
    smartBreakReason,
    dismissSmartBreak,
    checkSmartBreak,
    config: engineRef.current ? engineRef.current.getConfig() : null,
  };
}
