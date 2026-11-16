/**
 * FocusMate AI - useCalibration Hook
 * Manages the multi-step personal calibration wizard state, countdown timers,
 * sample collection, quality validation, and profile persistence.
 */

import { useState, useRef, useCallback, useEffect } from 'react';
import {
  CALIBRATION_STEPS,
  CALIBRATION_DURATIONS,
} from '../lib/constants.js';
import {
  validateCalibrationQuality,
  deriveCalibrationProfile,
  loadCalibrationProfile,
  saveCalibrationProfile,
  clearCalibrationProfile,
} from '../lib/calibration.js';
import { safeSet, STORAGE_KEYS } from '../lib/storage.js';

export function useCalibration({ onCalibrationComplete } = {}) {
  const [profile, setProfile] = useState(() => loadCalibrationProfile());
  const [currentStep, setCurrentStep] = useState(CALIBRATION_STEPS.PRE_TIPS);
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [error, setError] = useState(null);

  // Buffer references for samples
  const neutralSamplesRef = useRef([]);
  const closedSamplesRef = useRef([]);
  const screenSamplesRef = useRef([]);
  const missingNeutralCountRef = useRef(0);
  const missingClosedCountRef = useRef(0);

  const timerRef = useRef(null);
  const stepStartTimeRef = useRef(0);

  // Soft beep for step transitions
  const playBeep = useCallback((freq = 520, durationMs = 120) => {
    try {
      if (typeof window === 'undefined') return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + durationMs / 1000);
    } catch (e) {}
  }, []);

  const openWizard = useCallback(() => {
    setError(null);
    setCurrentStep(CALIBRATION_STEPS.PRE_TIPS);
    setIsWizardOpen(true);
  }, []);

  const closeWizard = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsWizardOpen(false);
    setError(null);
  }, []);

  const skipCalibration = useCallback(() => {
    safeSet(STORAGE_KEYS.CALIBRATION_SKIPPED, true);
    closeWizard();
  }, [closeWizard]);

  const startStep = useCallback((step) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setError(null);
    setCurrentStep(step);

    const duration = CALIBRATION_DURATIONS[step] || 10;
    setCountdown(duration);
    stepStartTimeRef.current = performance.now();
    playBeep(step === CALIBRATION_STEPS.CLOSED ? 440 : 660, 160);

    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [playBeep]);

  // Feed frame data into calibration collection
  const feedFrame = useCallback((frameData) => {
    if (!isWizardOpen) return;

    const { ear, yaw, pitch, mar, gazeH, gazeV, brightness, faceFound } = frameData;

    if (currentStep === CALIBRATION_STEPS.NEUTRAL) {
      if (!faceFound) {
        missingNeutralCountRef.current += 1;
      } else {
        neutralSamplesRef.current.push({ ear, yaw, pitch, mar, brightness });
      }
    } else if (currentStep === CALIBRATION_STEPS.CLOSED) {
      if (!faceFound) {
        missingClosedCountRef.current += 1;
      } else {
        closedSamplesRef.current.push({ ear, yaw, pitch, brightness });
      }
    } else if (currentStep === CALIBRATION_STEPS.SCREEN) {
      if (faceFound && gazeH !== undefined && gazeV !== undefined) {
        screenSamplesRef.current.push({ gazeH, gazeV });
      }
    }
  }, [isWizardOpen, currentStep]);

  // Handle countdown expiration transitions
  useEffect(() => {
    if (countdown === 0 && isWizardOpen) {
      if (currentStep === CALIBRATION_STEPS.NEUTRAL) {
        // Step 1 finished -> move to Step 2
        playBeep(440, 250);
        startStep(CALIBRATION_STEPS.CLOSED);
      } else if (currentStep === CALIBRATION_STEPS.CLOSED) {
        // Step 2 finished -> Validate quality
        playBeep(587, 250);

        const quality = validateCalibrationQuality({
          neutralSamples: neutralSamplesRef.current,
          closedSamples: closedSamplesRef.current,
          missingNeutralCount: missingNeutralCountRef.current,
          missingClosedCount: missingClosedCountRef.current,
        });

        if (!quality.isValid) {
          setError({
            messageEn: quality.error,
            messageBn: quality.errorBn,
          });
          playBeep(300, 300);
        } else {
          // Move to Step 3 (Screen Sweep)
          startStep(CALIBRATION_STEPS.SCREEN);
        }
      } else if (currentStep === CALIBRATION_STEPS.SCREEN) {
        // Step 3 finished -> Finalize Profile
        finishAndSaveProfile();
      }
    }
  }, [countdown, currentStep, isWizardOpen, playBeep, startStep]);

  const finishAndSaveProfile = useCallback(() => {
    const newProfile = deriveCalibrationProfile({
      neutralSamples: neutralSamplesRef.current,
      closedSamples: closedSamplesRef.current,
      screenSamples: screenSamplesRef.current,
    });

    saveCalibrationProfile(newProfile);
    setProfile(newProfile);
    playBeep(880, 300);
    setCurrentStep(CALIBRATION_STEPS.DONE);

    if (onCalibrationComplete) {
      onCalibrationComplete(newProfile);
    }
  }, [onCalibrationComplete, playBeep]);

  const restartCalibration = useCallback(() => {
    neutralSamplesRef.current = [];
    closedSamplesRef.current = [];
    screenSamplesRef.current = [];
    missingNeutralCountRef.current = 0;
    missingClosedCountRef.current = 0;
    setError(null);
    startStep(CALIBRATION_STEPS.NEUTRAL);
  }, [startStep]);

  const resetToDefaults = useCallback(() => {
    const def = clearCalibrationProfile();
    setProfile(def);
    closeWizard();
  }, [closeWizard]);

  return {
    isWizardOpen,
    currentStep,
    countdown,
    profile,
    error,
    openWizard,
    closeWizard,
    skipCalibration,
    startStep,
    restartCalibration,
    finishAndSaveProfile,
    resetToDefaults,
    feedFrame,
  };
}
