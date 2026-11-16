/**
 * FocusMate AI - Pure JavaScript Attention & Drowsiness Engine
 * 
 * Rules:
 * - Priority: Drowsy > Distracted > Focused
 * - Duration-based triggering (avoids single-frame false alarms)
 * - Moving average smoothing over the last 5 frames
 * - Session stats: focus streak, blink count, focus score, 60s timeline
 */

import {
  EAR_THRESHOLD,
  DROWSY_SECONDS,
  YAW_LIMIT,
  PITCH_LIMIT,
  DISTRACT_SECONDS,
  NO_FACE_SECONDS,
  MOVING_AVERAGE_WINDOW,
  STATE_TIMELINE_SECONDS,
  MIN_BLINK_DURATION_S,
  MAX_BLINK_DURATION_S,
  ATTENTION_STATES,
} from './constants.js';

export class AttentionEngine {
  constructor(options = {}) {
    // Configurable thresholds
    this.earThreshold = options.earThreshold ?? EAR_THRESHOLD;
    this.drowsySeconds = options.drowsySeconds ?? DROWSY_SECONDS;
    this.yawLimit = options.yawLimit ?? YAW_LIMIT;
    this.pitchLimit = options.pitchLimit ?? PITCH_LIMIT;
    this.distractSeconds = options.distractSeconds ?? DISTRACT_SECONDS;
    this.noFaceSeconds = options.noFaceSeconds ?? NO_FACE_SECONDS;
    this.windowSize = options.movingAverageWindow ?? MOVING_AVERAGE_WINDOW;

    this.reset();
  }

  /**
   * Reset all session counters and history buffers.
   */
  reset() {
    this.currentState = ATTENTION_STATES.IDLE;
    this.lastUpdateTime = null;

    // Moving average buffers
    this.earBuffer = [];
    this.yawBuffer = [];
    this.pitchBuffer = [];

    // Duration timer start timestamps (in ms)
    this.eyesClosedStartTime = null;
    this.distractedStartTime = null;
    this.noFaceStartTime = null;

    // Session Statistics
    this.totalActiveTime = 0; // seconds
    this.timeInState = {
      [ATTENTION_STATES.FOCUSED]: 0,
      [ATTENTION_STATES.DISTRACTED]: 0,
      [ATTENTION_STATES.DROWSY]: 0,
    };
    this.currentFocusStreak = 0; // consecutive seconds focused
    this.bestFocusStreak = 0;
    this.blinkCount = 0;
    this.focusScore = 100; // starts at 100%

    // 60-second rolling timeline buffer (1 entry per second)
    this.timeline = Array(STATE_TIMELINE_SECONDS).fill(ATTENTION_STATES.IDLE);
    this.lastTimelineSecond = null;
  }

  /**
   * Helper to push to a fixed-size smoothing buffer and return the average.
   * @param {number[]} buffer 
   * @param {number} value 
   * @returns {number}
   */
  _smooth(buffer, value) {
    buffer.push(value);
    if (buffer.length > this.windowSize) {
      buffer.shift();
    }
    const sum = buffer.reduce((acc, curr) => acc + curr, 0);
    return sum / buffer.length;
  }

  /**
   * Update engine with latest frame metrics.
   * 
   * @param {{ear: number, yaw: number, pitch: number, faceFound: boolean}} metrics 
   * @param {number} nowMs - High-resolution timestamp (performance.now() or Date.now())
   * @returns {Object} Full live session state snapshot
   */
  update({ ear, yaw, pitch, faceFound }, nowMs = performance.now()) {
    // Delta time calculation
    let deltaSec = 0;
    if (this.lastUpdateTime !== null) {
      deltaSec = Math.max(0, (nowMs - this.lastUpdateTime) / 1000);
      // Guard against huge leaps if the browser tab was suspended/switched
      if (deltaSec > 1.5) deltaSec = 0.05;
    }
    this.lastUpdateTime = nowMs;

    // Apply smoothing to metrics
    const smoothedEAR = faceFound ? this._smooth(this.earBuffer, ear) : 0;
    const smoothedYaw = faceFound ? this._smooth(this.yawBuffer, yaw) : 0;
    const smoothedPitch = faceFound ? this._smooth(this.pitchBuffer, pitch) : 0;

    let candidateState = ATTENTION_STATES.FOCUSED;

    // 1. Drowsiness Evaluation (Highest Priority) & Blink Tracking
    // Closed eyes condition: check if current frame eyes are closed below threshold
    const isEyesClosed = faceFound && (ear < this.earThreshold || smoothedEAR < this.earThreshold);

    if (isEyesClosed) {
      if (this.eyesClosedStartTime === null) {
        this.eyesClosedStartTime = nowMs;
      }
      const closedDuration = (nowMs - this.eyesClosedStartTime) / 1000;
      if (closedDuration >= this.drowsySeconds) {
        candidateState = ATTENTION_STATES.DROWSY;
      }
    } else {
      // Eyes are open: check if a natural blink just completed (< 0.5s and > 50ms)
      if (this.eyesClosedStartTime !== null) {
        const closedDuration = (nowMs - this.eyesClosedStartTime) / 1000;
        if (closedDuration >= MIN_BLINK_DURATION_S && closedDuration <= MAX_BLINK_DURATION_S) {
          this.blinkCount += 1;
        }
        this.eyesClosedStartTime = null;
      }
    }

    // 2. Distraction Evaluation (Second Priority - only if not already Drowsy)
    if (candidateState !== ATTENTION_STATES.DROWSY) {
      if (!faceFound) {
        // No face in view
        if (this.noFaceStartTime === null) {
          this.noFaceStartTime = nowMs;
        }
        const noFaceDuration = (nowMs - this.noFaceStartTime) / 1000;
        if (noFaceDuration >= this.noFaceSeconds) {
          candidateState = ATTENTION_STATES.DISTRACTED;
        }
      } else {
        this.noFaceStartTime = null;

        // Head pose check: turned left/right beyond yawLimit or up/down beyond pitchLimit
        const isHeadTurned = Math.abs(smoothedYaw) > this.yawLimit || Math.abs(smoothedPitch) > this.pitchLimit;

        if (isHeadTurned) {
          if (this.distractedStartTime === null) {
            this.distractedStartTime = nowMs;
          }
          const distractedDuration = (nowMs - this.distractedStartTime) / 1000;
          if (distractedDuration >= this.distractSeconds) {
            candidateState = ATTENTION_STATES.DISTRACTED;
          }
        } else {
          this.distractedStartTime = null;
        }
      }
    }

    this.currentState = candidateState;

    // Accumulate Session Time & Streaks
    if (deltaSec > 0) {
      this.totalActiveTime += deltaSec;
      if (this.timeInState[this.currentState] !== undefined) {
        this.timeInState[this.currentState] += deltaSec;
      }

      if (this.currentState === ATTENTION_STATES.FOCUSED) {
        this.currentFocusStreak += deltaSec;
        if (this.currentFocusStreak > this.bestFocusStreak) {
          this.bestFocusStreak = this.currentFocusStreak;
        }
      } else {
        this.currentFocusStreak = 0;
      }

      // Calculate Focus Score: (Focused Time / Total Active Time) * 100
      if (this.totalActiveTime > 0) {
        const focusedRatio = this.timeInState[ATTENTION_STATES.FOCUSED] / this.totalActiveTime;
        this.focusScore = Math.max(0, Math.min(100, Math.round(focusedRatio * 100)));
      }
    }

    // Update 60-Second Rolling Timeline (1 slot per second)
    const currentSecondFloor = Math.floor(nowMs / 1000);
    if (this.lastTimelineSecond === null || currentSecondFloor > this.lastTimelineSecond) {
      this.lastTimelineSecond = currentSecondFloor;
      this.timeline.push(this.currentState);
      if (this.timeline.length > STATE_TIMELINE_SECONDS) {
        this.timeline.shift();
      }
    }

    // Return complete state snapshot
    return {
      state: this.currentState,
      smoothedEAR: Math.round(smoothedEAR * 1000) / 1000,
      smoothedYaw: Math.round(smoothedYaw * 10) / 10,
      smoothedPitch: Math.round(smoothedPitch * 10) / 10,
      focusScore: this.focusScore,
      focusStreak: Math.round(this.currentFocusStreak),
      bestFocusStreak: Math.round(this.bestFocusStreak),
      blinkCount: this.blinkCount,
      totalActiveTime: Math.round(this.totalActiveTime),
      timeInState: {
        focused: Math.round(this.timeInState[ATTENTION_STATES.FOCUSED]),
        distracted: Math.round(this.timeInState[ATTENTION_STATES.DISTRACTED]),
        drowsy: Math.round(this.timeInState[ATTENTION_STATES.DROWSY]),
      },
      timeline: [...this.timeline],
      faceFound,
    };
  }
}
