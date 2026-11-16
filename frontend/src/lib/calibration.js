/**
 * FocusMate AI - Personal Baseline Calibration Engine
 * 
 * Computes individual physiological baselines to adapt detection to:
 * - Natural eye shapes, monolid vs deep-set eyes
 * - Neutral sitting posture & camera mounting height (relative yaw/pitch)
 * - Baseline resting mouth opening
 * - Screen dimensions & peripheral gaze boundaries
 */

import {
  EAR_THRESHOLD,
  DEFAULT_YAWN_MAR,
  CALIBRATION_QUALITY,
  DEFAULT_GAZE_BOUNDS,
  LOW_LIGHT_THRESHOLD,
} from './constants.js';
import { safeGet, safeSet, safeRemove, STORAGE_KEYS } from './storage.js';

/**
 * Calculates the mathematical median of a numerical array.
 * Highly robust against blinks and occasional tracking outliers.
 * 
 * @param {number[]} numbers 
 * @returns {number}
 */
export function computeMedian(numbers) {
  if (!numbers || numbers.length === 0) return 0;
  const sorted = [...numbers].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2.0;
  }
  return sorted[mid];
}

/**
 * Validates calibration data quality before generating a profile.
 * 
 * @param {Object} data 
 * @returns {{isValid: boolean, error?: string, errorBn?: string}}
 */
export function validateCalibrationQuality({
  neutralSamples,
  closedSamples,
  missingNeutralCount = 0,
  missingClosedCount = 0,
}) {
  const totalNeutral = (neutralSamples?.length || 0) + missingNeutralCount;
  const totalClosed = (closedSamples?.length || 0) + missingClosedCount;

  // 1. Check Face Visibility Ratio (< 20% missing)
  if (totalNeutral > 0 && missingNeutralCount / totalNeutral > CALIBRATION_QUALITY.MAX_MISSING_FACE_RATIO) {
    return {
      isValid: false,
      code: 'FACE_LOST_NEUTRAL',
      error: 'Face was not detected consistently during Step 1. Please stay centered facing the camera.',
      errorBn: 'ধাপ ১ চলাকালে মুখটি ক্যামেরায় সঠিকভাবে দেখা যায়নি। অনুগ্রহ করে ক্যামেরার সামনে সোজা হয়ে বসুন।',
    };
  }

  if (totalClosed > 0 && missingClosedCount / totalClosed > CALIBRATION_QUALITY.MAX_MISSING_FACE_RATIO) {
    return {
      isValid: false,
      code: 'FACE_LOST_CLOSED',
      error: 'Face was lost during Step 2. Keep head stable while closing your eyes.',
      errorBn: 'ধাপ ২ চলাকালে চোখ বন্ধ করার সময় মুখ সরে গিয়েছিল। মাথা স্থির রেখে চোখ বন্ধ রাখুন।',
    };
  }

  // 2. Check Brightness
  const brightnessSamples = neutralSamples?.map((s) => s.brightness || 100) || [];
  const medianBrightness = computeMedian(brightnessSamples);
  if (medianBrightness < CALIBRATION_QUALITY.MIN_BRIGHTNESS) {
    return {
      isValid: false,
      code: 'TOO_DARK',
      error: 'Lighting is too dim for precise eye tracking. Please improve your room lighting.',
      errorBn: 'ঘরের আলো চোখের ট্র্যাকিংয়ের জন্য খুব কম। অনুগ্রহ করে আরও ভালো আলোর ব্যবস্থা করুন।',
    };
  }

  // 3. Compute open & closed EAR
  const openEARSamples = neutralSamples?.map((s) => s.ear) || [];
  const closedEARSamples = closedSamples?.map((s) => s.ear) || [];

  if (openEARSamples.length === 0 || closedEARSamples.length === 0) {
    return {
      isValid: false,
      code: 'NO_SAMPLES',
      error: 'Insufficient landmark samples collected. Please try again.',
      errorBn: 'পর্যাপ্ত ফ্রেম পাওয়া যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।',
    };
  }

  const openEAR = computeMedian(openEARSamples);
  const closedEAR = computeMedian(closedEARSamples);

  // 4. Check Eye Contrast (openEAR - closedEAR >= 0.06)
  const earDiff = openEAR - closedEAR;
  if (earDiff < CALIBRATION_QUALITY.MIN_EAR_DIFF) {
    return {
      isValid: false,
      code: 'INSUFFICIENT_EYE_DIFF',
      error: `Eye contrast was too low (${earDiff.toFixed(2)} < 0.06). Ensure eyes were fully closed in Step 2 or check for glasses reflection.`,
      errorBn: `চোখের খোলা ও বন্ধ অবস্থার তফাৎ স্পষ্ট নয় (${earDiff.toFixed(2)} < 0.06)। চোখ পুরোপুরি বন্ধ করেছিলেন কিনা অথবা চশমার প্রতিফলন আছে কিনা দেখুন।`,
    };
  }

  return { isValid: true, openEAR, closedEAR, medianBrightness };
}

/**
 * Computes a complete personalized profile from raw calibration steps.
 * 
 * Threshold Math:
 *   earThreshold = closedEAR + (openEAR - closedEAR) * 0.5
 *   Clamped to [0.12, 0.28]
 *   yawnMAR = max(0.55, neutralMAR * 2.2)
 * 
 * @param {Object} rawData 
 * @returns {Object} Personalized calibration profile
 */
export function deriveCalibrationProfile({
  neutralSamples,
  closedSamples,
  screenSamples = [],
}) {
  const openEAR = computeMedian(neutralSamples.map((s) => s.ear));
  const closedEAR = computeMedian(closedSamples.map((s) => s.ear));

  // 50% midpoint threshold between personal open and closed eye ratios
  const rawThreshold = closedEAR + (openEAR - closedEAR) * 0.5;
  const earThreshold = Math.max(
    CALIBRATION_QUALITY.CLAMP_EAR_MIN,
    Math.min(CALIBRATION_QUALITY.CLAMP_EAR_MAX, Math.round(rawThreshold * 1000) / 1000)
  );

  // Neutral Head Posture Baselines
  const neutralYaw = Math.round(computeMedian(neutralSamples.map((s) => s.yaw)) * 10) / 10;
  const neutralPitch = Math.round(computeMedian(neutralSamples.map((s) => s.pitch)) * 10) / 10;
  const neutralMAR = Math.round(computeMedian(neutralSamples.map((s) => s.mar || 0.18)) * 100) / 100;

  // Yawn threshold relative to neutral mouth opening
  const yawnMAR = Math.max(0.55, Math.round(neutralMAR * 2.2 * 100) / 100);

  // Gaze Boundaries
  let gazeBounds = { ...DEFAULT_GAZE_BOUNDS };
  if (screenSamples && screenSamples.length >= 10) {
    const validH = screenSamples.map((s) => s.gazeH).filter((v) => typeof v === 'number' && !isNaN(v));
    const validV = screenSamples.map((s) => s.gazeV).filter((v) => typeof v === 'number' && !isNaN(v));

    if (validH.length > 0 && validV.length > 0) {
      const minH = Math.max(0.08, Math.min(...validH) - 0.05);
      const maxH = Math.min(0.92, Math.max(...validH) + 0.05);
      const minV = Math.max(0.08, Math.min(...validV) - 0.05);
      const maxV = Math.min(0.92, Math.max(...validV) + 0.05);

      if (maxH > minH && maxV > minV) {
        gazeBounds = {
          minH: Math.round(minH * 100) / 100,
          maxH: Math.round(maxH * 100) / 100,
          minV: Math.round(minV * 100) / 100,
          maxV: Math.round(maxV * 100) / 100,
        };
      }
    }
  }

  return {
    version: 1,
    timestamp: Date.now(),
    isCalibrated: true,
    openEAR: Math.round(openEAR * 1000) / 1000,
    closedEAR: Math.round(closedEAR * 1000) / 1000,
    earThreshold,
    neutralMAR,
    yawnThreshold: yawnMAR,
    neutralYaw,
    neutralPitch,
    gazeBounds,
  };
}

/**
 * Returns default fallback profile from constants.
 */
export function getDefaultProfile() {
  return {
    version: 1,
    timestamp: 0,
    isCalibrated: false,
    openEAR: 0.30,
    closedEAR: 0.12,
    earThreshold: EAR_THRESHOLD,
    neutralMAR: 0.18,
    yawnThreshold: DEFAULT_YAWN_MAR,
    neutralYaw: 0,
    neutralPitch: 0,
    gazeBounds: { ...DEFAULT_GAZE_BOUNDS },
  };
}

/**
 * Load saved profile from localStorage, or return default profile.
 */
export function loadCalibrationProfile() {
  const saved = safeGet(STORAGE_KEYS.CALIBRATION, null);
  if (saved && saved.version === 1 && saved.earThreshold) {
    return saved;
  }
  return getDefaultProfile();
}

/**
 * Persist calibration profile.
 */
export function saveCalibrationProfile(profile) {
  return safeSet(STORAGE_KEYS.CALIBRATION, profile);
}

/**
 * Reset profile back to defaults.
 */
export function clearCalibrationProfile() {
  safeRemove(STORAGE_KEYS.CALIBRATION);
  return getDefaultProfile();
}
