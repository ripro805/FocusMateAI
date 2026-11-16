/**
 * FocusMate AI - Yawn Detector
 * 
 * Separates authentic physiological yawning from normal speech, smiling, or laughing:
 * - Speech/laughter: rapid oscillating lip movements lasting < 1.0 second.
 * - Yawning: sustained involuntary mouth opening (MAR > threshold) for at least 1.5 seconds.
 */

import {
  DEFAULT_YAWN_MAR,
  YAWN_DURATION_SECONDS,
  YAWN_FATIGUE_THRESHOLD,
  YAWN_WINDOW_MS,
} from './constants.js';

/**
 * Pure evaluation helper to determine if a yawn condition is met.
 * @param {number} durationS 
 * @param {number} mar 
 * @param {number} threshold 
 * @returns {boolean}
 */
export function isYawnCondition(durationS, mar, threshold = DEFAULT_YAWN_MAR) {
  return mar >= threshold && durationS >= YAWN_DURATION_SECONDS;
}

export class YawnDetector {
  constructor(options = {}) {
    this.yawnThreshold = options.yawnThreshold || DEFAULT_YAWN_MAR;
    this.minDurationS = options.minDurationS || YAWN_DURATION_SECONDS;
    this.yawnWindowMs = options.yawnWindowMs || YAWN_WINDOW_MS;

    this.yawnStartTime = null;
    this.isCurrentlyYawning = false;
    this.peakMAR = 0;

    this.sessionYawnCount = 0;
    this.yawnEvents = []; // { timestamp, duration, peakMAR }
  }

  /**
   * Reset yawn detector state.
   */
  reset() {
    this.yawnStartTime = null;
    this.isCurrentlyYawning = false;
    this.peakMAR = 0;
    this.sessionYawnCount = 0;
    this.yawnEvents = [];
  }

  /**
   * Update detector with current frame MAR.
   * 
   * @param {number} timestamp - High-res timestamp (ms)
   * @param {number} mar - Current computed Mouth Aspect Ratio
   * @param {number} [customThreshold] - Calibrated yawn threshold
   * @returns {Object} Yawn state snapshot
   */
  update(timestamp, mar, customThreshold = null) {
    const threshold = customThreshold || this.yawnThreshold;

    let isNewYawnTriggered = false;
    let currentDurationS = 0;

    if (mar >= threshold) {
      if (this.yawnStartTime === null) {
        this.yawnStartTime = timestamp;
        this.peakMAR = mar;
      } else {
        if (mar > this.peakMAR) this.peakMAR = mar;
      }

      currentDurationS = (timestamp - this.yawnStartTime) / 1000;

      // When continuous opening surpasses 1.5 seconds, trigger a confirmed yawn
      if (currentDurationS >= this.minDurationS && !this.isCurrentlyYawning) {
        this.isCurrentlyYawning = true;
        isNewYawnTriggered = true;
        this.sessionYawnCount += 1;
        this.yawnEvents.push({
          timestamp,
          duration: currentDurationS,
          peakMAR: this.peakMAR,
        });
      }
    } else {
      // Mouth closed or returned below threshold
      this.yawnStartTime = null;
      this.isCurrentlyYawning = false;
      this.peakMAR = 0;
      currentDurationS = 0;
    }

    // Filter events in the last 10 minutes (YAWN_WINDOW_MS)
    const cutoff = timestamp - this.yawnWindowMs;
    const recentYawns = this.yawnEvents.filter((e) => e.timestamp >= cutoff);
    const recentYawnCount = recentYawns.length;

    // Fatigue signal: 3 or more yawns in 10 minutes
    const isYawnFatigue = recentYawnCount >= YAWN_FATIGUE_THRESHOLD;

    return {
      mar: Math.round(mar * 100) / 100,
      isYawning: this.isCurrentlyYawning,
      isNewYawnTriggered,
      currentYawnDuration: Math.round(currentDurationS * 10) / 10,
      sessionYawnCount: this.sessionYawnCount,
      recentYawnCount,
      isYawnFatigue,
      yawnThreshold: threshold,
    };
  }
}
