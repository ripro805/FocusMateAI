/**
 * FocusMate AI - PERCLOS (Percentage of Eye Closure) Monitor
 * 
 * Standardized Psychophysiological Fatigue Metric:
 * PERCLOS measures the proportion of time the eyelids cover 80%+ of the pupil
 * over a sliding time window (typically 60 seconds).
 * 
 * Unlike simple frame counting, this implementation is timestamp-weighted
 * to be independent of fluctuating camera frame rates.
 */

import {
  PERCLOS_WINDOW_MS,
  PERCLOS_ALERT_MAX,
  PERCLOS_TIRED_MAX,
  MICROSLEEP_SECONDS,
} from './constants.js';

/**
 * Calculates PERCLOS from an array of timestamped eye state records.
 * 
 * @param {Array<{timestamp: number, isClosed: boolean}>} samples 
 * @param {number} windowMs - Window duration in ms (default 60,000)
 * @param {number} nowMs - Current timestamp
 * @returns {{perclos: number, closedMs: number, windowActiveMs: number, level: string}}
 */
export function calculatePERCLOS(samples, windowMs = PERCLOS_WINDOW_MS, nowMs = performance.now()) {
  if (!samples || samples.length < 2) {
    return { perclos: 0, closedMs: 0, windowActiveMs: 0, level: 'alert' };
  }

  const windowStart = nowMs - windowMs;
  let totalClosedMs = 0;
  let totalActiveMs = 0;

  for (let i = 0; i < samples.length - 1; i++) {
    const sCurr = samples[i];
    const sNext = samples[i + 1];

    // Skip samples that ended before the window
    if (sNext.timestamp < windowStart) continue;

    // Clip interval to the sliding window boundary
    const start = Math.max(sCurr.timestamp, windowStart);
    const end = Math.min(sNext.timestamp, nowMs);
    const delta = Math.max(0, end - start);

    // Filter out huge pauses/suspensions (e.g. computer sleep or tab switch)
    if (delta > 0 && delta < 2000) {
      totalActiveMs += delta;
      if (sCurr.isClosed) {
        totalClosedMs += delta;
      }
    }
  }

  // Prevent divide-by-zero or insignificant sample duration
  if (totalActiveMs < 2000) {
    return { perclos: 0, closedMs: totalClosedMs, windowActiveMs: totalActiveMs, level: 'alert' };
  }

  const perclosRatio = totalClosedMs / totalActiveMs;
  const perclos = Math.max(0, Math.min(100, Math.round(perclosRatio * 1000) / 10));

  let level = 'alert';
  if (perclos >= PERCLOS_TIRED_MAX) {
    level = 'drowsy_risk';
  } else if (perclos >= PERCLOS_ALERT_MAX) {
    level = 'tired';
  }

  return {
    perclos,
    closedMs: Math.round(totalClosedMs),
    windowActiveMs: Math.round(totalActiveMs),
    level,
  };
}

export class PERCLOSMonitor {
  constructor(windowMs = PERCLOS_WINDOW_MS) {
    this.windowMs = windowMs;
    this.samples = []; // { timestamp, isClosed, ear }
    this.blinks = [];  // { timestamp, duration }
    this.closureStartTime = null;
    this.currentClosureDuration = 0;
    this.recentMicrosleep = false;
    this.lastMicrosleepTimestamp = null;
  }

  /**
   * Reset all history buffers.
   */
  reset() {
    this.samples = [];
    this.blinks = [];
    this.closureStartTime = null;
    this.currentClosureDuration = 0;
    this.recentMicrosleep = false;
    this.lastMicrosleepTimestamp = null;
  }

  /**
   * Record a video frame's EAR measurement.
   * 
   * @param {number} timestamp - High resolution timestamp (ms)
   * @param {number} ear - Current computed EAR
   * @param {number} threshold - Calibrated eye-closed threshold
   * @returns {Object} Live PERCLOS & Microsleep telemetry
   */
  addSample(timestamp, ear, threshold) {
    const isClosed = ear < threshold;

    // Prune expired samples outside sliding window
    const cutoff = timestamp - this.windowMs;
    while (this.samples.length > 0 && this.samples[0].timestamp < cutoff) {
      this.samples.shift();
    }

    this.samples.push({ timestamp, isClosed, ear });

    // Continuous Closure & Microsleep Monitoring
    let isMicrosleep = false;
    if (isClosed) {
      if (this.closureStartTime === null) {
        this.closureStartTime = timestamp;
      }
      this.currentClosureDuration = (timestamp - this.closureStartTime) / 1000;
      if (this.currentClosureDuration >= MICROSLEEP_SECONDS) {
        isMicrosleep = true;
        this.recentMicrosleep = true;
        this.lastMicrosleepTimestamp = timestamp;
      }
    } else {
      this.closureStartTime = null;
      this.currentClosureDuration = 0;
    }

    // Expire microsleep flag after 10 seconds of clear recovery
    if (this.recentMicrosleep && this.lastMicrosleepTimestamp && (timestamp - this.lastMicrosleepTimestamp > 10000)) {
      this.recentMicrosleep = false;
    }

    return this.getMetrics(timestamp, isMicrosleep);
  }

  /**
   * Record a completed blink event.
   * @param {number} timestamp 
   * @param {number} durationS 
   */
  recordBlink(timestamp, durationS) {
    this.blinks.push({ timestamp, duration: durationS });
    const cutoff = timestamp - this.windowMs;
    while (this.blinks.length > 0 && this.blinks[0].timestamp < cutoff) {
      this.blinks.shift();
    }
  }

  /**
   * Compute comprehensive fatigue telemetry.
   * @param {number} now 
   * @param {boolean} [currentMicrosleep=false] 
   */
  getMetrics(now = performance.now(), currentMicrosleep = false) {
    const perclosResult = calculatePERCLOS(this.samples, this.windowMs, now);

    // Prune old blinks
    const cutoff = now - this.windowMs;
    const recentBlinks = this.blinks.filter((b) => b.timestamp >= cutoff);
    const blinkCount = recentBlinks.length;

    // Average blink duration in seconds
    const totalDuration = recentBlinks.reduce((acc, b) => acc + b.duration, 0);
    const avgBlinkDurationS = blinkCount > 0 ? Math.round((totalDuration / blinkCount) * 1000) / 1000 : 0.20;

    // Fatigue signal: blink duration rising above 350ms indicates drowsiness
    const isBlinkDurationProlonged = avgBlinkDurationS > 0.35 && blinkCount >= 3;

    return {
      perclos: perclosResult.perclos,
      perclosLevel: perclosResult.level, // 'alert' | 'tired' | 'drowsy_risk'
      closedMs: perclosResult.closedMs,
      windowActiveMs: perclosResult.windowActiveMs,
      isMicrosleep: currentMicrosleep || (this.currentClosureDuration >= MICROSLEEP_SECONDS),
      recentMicrosleep: this.recentMicrosleep,
      currentClosureDuration: Math.round(this.currentClosureDuration * 10) / 10,
      blinkRatePerMin: blinkCount, // over 60s window
      avgBlinkDurationS,
      isBlinkDurationProlonged,
    };
  }
}
