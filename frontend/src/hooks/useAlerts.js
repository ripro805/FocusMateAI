/**
 * FocusMate AI - useAlerts Hook
 * Connects pure-JS AlertManager with React state and handles audio unlocking.
 */

import { useState, useRef, useCallback, useEffect } from 'react';
import { AlertManager } from '../lib/alertManager.js';
import { ALERT_LEVELS } from '../lib/constants.js';

export function useAlerts({ settings } = {}) {
  const alertManagerRef = useRef(new AlertManager());
  const [activeAlert, setActiveAlert] = useState({
    level: ALERT_LEVELS.NONE,
    condition: null,
    message: null,
    isBreakSuggested: false,
    isGentle: false,
  });

  // Sync settings whenever they change
  useEffect(() => {
    if (settings) {
      alertManagerRef.current.updateSettings(settings);
    }
  }, [settings]);

  const unlockAudio = useCallback(() => {
    alertManagerRef.current.soundEngine.unlock();
  }, []);

  const startSession = useCallback(() => {
    alertManagerRef.current.startSession();
    setActiveAlert({
      level: ALERT_LEVELS.NONE,
      condition: null,
      message: null,
      isBreakSuggested: false,
      isGentle: false,
    });
  }, []);

  const stopSession = useCallback(() => {
    alertManagerRef.current.stopSession();
    setActiveAlert({
      level: ALERT_LEVELS.NONE,
      condition: null,
      message: null,
      isBreakSuggested: false,
      isGentle: false,
    });
  }, []);

  const processEngineState = useCallback((engineState, reasons) => {
    const alert = alertManagerRef.current.update(engineState, reasons);
    setActiveAlert(alert);
    return alert;
  }, []);

  const dismissAlert = useCallback(() => {
    setActiveAlert((prev) => ({ ...prev, level: ALERT_LEVELS.NONE }));
  }, []);

  return {
    activeAlert,
    unlockAudio,
    startSession,
    stopSession,
    processEngineState,
    dismissAlert,
  };
}
