/**
 * FocusMate AI - Iris-Based Gaze Tracker
 * 
 * Computes normalized horizontal and vertical gaze ratios using MediaPipe iris landmarks.
 * Gaze ratio indicates eye position relative to eye corners:
 * - Horizontal ~0.5: Center look. < 0.25: Looking far right. > 0.75: Looking far left.
 * - Vertical ~0.5: Center look. < 0.25: Looking up. > 0.75: Looking down.
 * 
 * Safety Rule: Gaze is inherently noisy and NEVER triggers Drowsiness alone.
 */

import {
  IRIS_RIGHT_CENTER,
  IRIS_LEFT_CENTER,
  RIGHT_EYE_OUTER,
  RIGHT_EYE_INNER,
  LEFT_EYE_INNER,
  LEFT_EYE_OUTER,
  RIGHT_EYE_UPPER,
  RIGHT_EYE_LOWER,
  LEFT_EYE_UPPER,
  LEFT_EYE_LOWER,
  DEFAULT_GAZE_BOUNDS,
  GAZE_SMOOTHING_ALPHA,
  DISTRACT_SECONDS,
  YAW_LIMIT,
} from './constants.js';

/**
 * Pure calculation of raw horizontal and vertical gaze ratios from 478 landmarks.
 * 
 * @param {Array<{x: number, y: number}>} landmarks 
 * @returns {{gazeH: number, gazeV: number, isValid: boolean}}
 */
export function calculateGazeRatio(landmarks) {
  if (!landmarks || landmarks.length < 474) {
    return { gazeH: 0.5, gazeV: 0.5, isValid: false };
  }

  const rIris = landmarks[IRIS_RIGHT_CENTER];
  const lIris = landmarks[IRIS_LEFT_CENTER];
  const rOuter = landmarks[RIGHT_EYE_OUTER];
  const rInner = landmarks[RIGHT_EYE_INNER];
  const lInner = landmarks[LEFT_EYE_INNER];
  const lOuter = landmarks[LEFT_EYE_OUTER];

  const rUpper = landmarks[RIGHT_EYE_UPPER];
  const rLower = landmarks[RIGHT_EYE_LOWER];
  const lUpper = landmarks[LEFT_EYE_UPPER];
  const lLower = landmarks[LEFT_EYE_LOWER];

  if (!rIris || !lIris || !rOuter || !rInner || !lInner || !lOuter || !rUpper || !rLower || !lUpper || !lLower) {
    return { gazeH: 0.5, gazeV: 0.5, isValid: false };
  }

  // Horizontal span
  const rWidth = Math.abs(rInner.x - rOuter.x);
  const lWidth = Math.abs(lOuter.x - lInner.x);

  if (rWidth < 1e-5 || lWidth < 1e-5) {
    return { gazeH: 0.5, gazeV: 0.5, isValid: false };
  }

  // Right eye horizontal ratio: 0 (outer) to 1 (inner)
  const rRatioH = (rIris.x - Math.min(rOuter.x, rInner.x)) / rWidth;
  // Left eye horizontal ratio
  const lRatioH = (lIris.x - Math.min(lOuter.x, lInner.x)) / lWidth;
  const avgH = (rRatioH + lRatioH) / 2.0;

  // Vertical span
  const rHeight = Math.abs(rLower.y - rUpper.y);
  const lHeight = Math.abs(lLower.y - lUpper.y);

  if (rHeight < 1e-5 || lHeight < 1e-5) {
    return { gazeH: Math.max(0, Math.min(1, avgH)), gazeV: 0.5, isValid: true };
  }

  const rRatioV = (rIris.y - Math.min(rUpper.y, rLower.y)) / rHeight;
  const lRatioV = (lIris.y - Math.min(lUpper.y, lLower.y)) / lHeight;
  const avgV = (rRatioV + lRatioV) / 2.0;

  return {
    gazeH: Math.max(0, Math.min(1, Math.round(avgH * 1000) / 1000)),
    gazeV: Math.max(0, Math.min(1, Math.round(avgV * 1000) / 1000)),
    isValid: true,
  };
}

export class GazeTracker {
  constructor(options = {}) {
    this.alpha = options.alpha || GAZE_SMOOTHING_ALPHA;
    this.bounds = options.bounds || DEFAULT_GAZE_BOUNDS;
    this.distractSeconds = options.distractSeconds || DISTRACT_SECONDS;

    this.smoothedH = 0.5;
    this.smoothedV = 0.5;
    this.isInitialized = false;

    this.gazeOffScreenStartTime = null;
    this.isGazeDistracted = false;
  }

  /**
   * Set custom calibrated gaze boundaries.
   * @param {{minH: number, maxH: number, minV: number, maxV: number}} bounds 
   */
  setBounds(bounds) {
    if (bounds && bounds.minH !== undefined && bounds.maxH !== undefined) {
      this.bounds = {
        minH: Math.max(0.05, bounds.minH),
        maxH: Math.min(0.95, bounds.maxH),
        minV: Math.max(0.05, bounds.minV || 0.15),
        maxV: Math.min(0.95, bounds.maxV || 0.85),
      };
    }
  }

  /**
   * Reset gaze state.
   */
  reset() {
    this.smoothedH = 0.5;
    this.smoothedV = 0.5;
    this.isInitialized = false;
    this.gazeOffScreenStartTime = null;
    this.isGazeDistracted = false;
  }

  /**
   * Update gaze tracking with current frame landmarks.
   * 
   * @param {number} timestamp - High resolution timestamp (ms)
   * @param {Array} landmarks - MediaPipe 478 landmarks
   * @param {number} currentYaw - Head yaw in degrees
   * @returns {Object} Gaze telemetry
   */
  update(timestamp, landmarks, currentYaw = 0) {
    const raw = calculateGazeRatio(landmarks);

    if (!raw.isValid) {
      return {
        gazeH: this.smoothedH,
        gazeV: this.smoothedV,
        isOnScreen: true,
        isGazeDistracted: false,
        isValid: false,
      };
    }

    // Exponential Moving Average Smoothing
    if (!this.isInitialized) {
      this.smoothedH = raw.gazeH;
      this.smoothedV = raw.gazeV;
      this.isInitialized = true;
    } else {
      this.smoothedH = this.alpha * raw.gazeH + (1 - this.alpha) * this.smoothedH;
      this.smoothedV = this.alpha * raw.gazeV + (1 - this.alpha) * this.smoothedV;
    }

    const h = Math.round(this.smoothedH * 100) / 100;
    const v = Math.round(this.smoothedV * 100) / 100;

    // Check if gaze is within on-screen bounding area
    const isWithinHorizontal = h >= this.bounds.minH && h <= this.bounds.maxH;
    const isWithinVertical = v >= this.bounds.minV && v <= this.bounds.maxV;
    const isOnScreen = isWithinHorizontal && isWithinVertical;

    // Distraction detection: gaze off-screen while head is facing forward (< YAW_LIMIT)
    const isHeadForward = Math.abs(currentYaw) <= YAW_LIMIT;

    if (!isOnScreen && isHeadForward) {
      if (this.gazeOffScreenStartTime === null) {
        this.gazeOffScreenStartTime = timestamp;
      }
      const durationS = (timestamp - this.gazeOffScreenStartTime) / 1000;
      if (durationS >= this.distractSeconds) {
        this.isGazeDistracted = true;
      }
    } else {
      this.gazeOffScreenStartTime = null;
      this.isGazeDistracted = false;
    }

    return {
      gazeH: h,
      gazeV: v,
      isOnScreen,
      isGazeDistracted: this.isGazeDistracted,
      bounds: this.bounds,
      isValid: true,
    };
  }
}
