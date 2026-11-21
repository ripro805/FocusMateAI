/**
 * FocusMate AI - Sensitivity Presets & Settings Manager
 * 
 * Supports:
 * - Low / Medium / High Sensitivity Presets
 * - Gentle Mode: Soft notifications only, no voice, no full-screen takeover
 * - Merges calibrated personal baselines with runtime sensitivity multipliers
 */

import {
  SENSITIVITY_MODES,
  SENSITIVITY_PRESETS,
  DROWSY_SECONDS,
  DISTRACT_SECONDS,
  YAW_LIMIT,
  PITCH_LIMIT,
  PERCLOS_ALERT_MAX,
  PERCLOS_TIRED_MAX,
} from './constants.js';
import { safeGet, safeSet, STORAGE_KEYS } from './storage.js';

export { SENSITIVITY_PRESETS };

export const DEFAULT_SETTINGS = {
  sensitivity: SENSITIVITY_MODES.MEDIUM,
  gentleMode: false,
  soundEnabled: true,
  volume: 0.75, // 0.0 to 1.0
  voiceAlerts: true,
  vibration: true,
  notificationsEnabled: false,
  language: 'bn', // 'bn' | 'en'
  readingModeManual: false,
  privacyMode: false,
  phoneDetectionEnabled: false,
  phoneSensitivity: 'medium',
  phoneAlertsEnabled: true,
  phoneShowBoxes: true,
  phoneConsentSeen: false,
};

/**
 * Loads persisted settings or returns default settings.
 * @returns {typeof DEFAULT_SETTINGS}
 */
export function loadSettings() {
  const saved = safeGet(STORAGE_KEYS.SETTINGS, null);
  if (saved && typeof saved === 'object') {
    return { ...DEFAULT_SETTINGS, ...saved };
  }
  return { ...DEFAULT_SETTINGS };
}

/**
 * Saves settings to localStorage.
 * @param {Object} settings 
 */
export function saveSettings(settings) {
  return safeSet(STORAGE_KEYS.SETTINGS, settings);
}

/**
 * Computes active runtime thresholds by applying sensitivity preset & gentle mode
 * on top of the calibrated profile.
 * 
 * @param {Object} params
 * @param {Object} params.calibration - Active calibration profile
 * @param {string} [params.sensitivity] - 'low' | 'medium' | 'high'
 * @param {boolean} [params.gentleMode] - Exam night gentle mode flag
 * @returns {Object} Finalized engine thresholds
 */
export function computeActiveThresholds({
  calibration,
  sensitivity = SENSITIVITY_MODES.MEDIUM,
  gentleMode = false,
}) {
  const preset = SENSITIVITY_PRESETS[sensitivity] || SENSITIVITY_PRESETS[SENSITIVITY_MODES.MEDIUM];

  // Base values from calibration or defaults
  const earThreshold = calibration?.earThreshold || 0.20;
  const neutralYaw = calibration?.neutralYaw || 0;
  const neutralPitch = calibration?.neutralPitch || 0;
  const yawnThreshold = calibration?.yawnThreshold || 0.55;
  const gazeBounds = calibration?.gazeBounds || { minH: 0.22, maxH: 0.78, minV: 0.20, maxV: 0.80 };

  // Scaled duration limits
  let drowsySeconds = DROWSY_SECONDS * preset.drowsyMultiplier;
  let distractSeconds = DISTRACT_SECONDS * preset.distractMultiplier;

  // Gentle mode adds extra tolerance to prevent jarring alerts
  if (gentleMode) {
    drowsySeconds += 0.8;
    distractSeconds += 1.0;
  }

  // Scaled posture limits
  const yawLimit = Math.round(YAW_LIMIT * preset.poseLimitMultiplier * 10) / 10;
  const pitchLimit = Math.round(PITCH_LIMIT * preset.poseLimitMultiplier * 10) / 10;

  // Scaled PERCLOS thresholds
  const perclosTired = Math.round(PERCLOS_ALERT_MAX * preset.perclosMultiplier);
  const perclosDrowsyRisk = Math.round(PERCLOS_TIRED_MAX * preset.perclosMultiplier);

  return {
    earThreshold,
    neutralYaw,
    neutralPitch,
    yawLimit,
    pitchLimit,
    drowsySeconds: Math.round(drowsySeconds * 10) / 10,
    distractSeconds: Math.round(distractSeconds * 10) / 10,
    yawnThreshold,
    gazeBounds,
    perclosTired,
    perclosDrowsyRisk,
    gentleMode,
    sensitivity,
  };
}
