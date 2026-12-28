/**
 * FocusMate AI - Module 1 + Module 2 Attention & Drowsiness Engine
 * 
 * Combines Multi-Modal Signals:
 * 1. Personal Calibrated Baselines (Relative Yaw/Pitch, Calibrated EAR Threshold)
 * 2. 60-Second Sliding-Window PERCLOS + Microsleep Tracking
 * 3. 1.5s Sustained Physiological Yawn Detection
 * 4. Iris-Based Gaze Tracking
 * 5. Reading/Writing Mode with Linear Pitch-Compensated EAR & Nodding-Off Detection
 * 6. Multi-Factor Fatigue Index (Level 0 to 3)
 * 7. Transparent Reason Diagnostics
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
  READING_PITCH_MIN,
  READING_PITCH_MAX,
  READING_MAX_AUTO_SECONDS,
  NODDING_OFF_VELOCITY,
  FATIGUE_LEVELS,
} from './constants.js';
import { getCompensatedEAR } from './metrics.js';
import { PERCLOSMonitor } from './perclos.js';
import { YawnDetector } from './yawn.js';
import { GazeTracker } from './gaze.js';
import { computeActiveThresholds } from './sensitivity.js';

export class AttentionEngine {
  constructor(options = {}) {
    // Sub-monitors
    this.perclosMonitor = new PERCLOSMonitor();
    this.yawnDetector = new YawnDetector();
    this.gazeTracker = new GazeTracker();

    // Configuration & Thresholds
    this.activeThresholds = computeActiveThresholds({
      calibration: options.calibration || null,
      sensitivity: options.sensitivity || 'medium',
      gentleMode: options.gentleMode || false,
    });

    this.windowSize = options.movingAverageWindow || MOVING_AVERAGE_WINDOW;
    this.manualReadingMode = options.manualReadingMode || false;

    this.reset();
  }

  /**
   * Reset all session states and metrics.
   */
  reset() {
    this.currentState = ATTENTION_STATES.IDLE;
    this.lastUpdateTime = null;

    // Moving average buffers
    this.earBuffer = [];
    this.yawBuffer = [];
    this.pitchBuffer = [];
    this.marBuffer = [];

    // Duration timer start timestamps (ms)
    this.eyesClosedStartTime = null;
    this.distractedStartTime = null;
    this.noFaceStartTime = null;

    // Reading Mode Timers & Nodding-Off tracking
    this.readingModeStartTime = null;
    this.lastPitch = null;
    this.lastPitchTimestamp = null;
    this.isNoddingOff = false;

    // Sub-monitors reset
    this.perclosMonitor.reset();
    this.yawnDetector.reset();
    this.gazeTracker.reset();

    // Session Statistics
    this.totalActiveTime = 0; // seconds
    this.timeInState = {
      [ATTENTION_STATES.FOCUSED]: 0,
      [ATTENTION_STATES.DISTRACTED]: 0,
      [ATTENTION_STATES.DROWSY]: 0,
      phone: 0,
    };
    this.currentFocusStreak = 0;
    this.bestFocusStreak = 0;
    this.blinkCount = 0;
    this.focusScore = 100;

    // 60-Second rolling timeline
    this.timeline = Array(STATE_TIMELINE_SECONDS).fill(ATTENTION_STATES.IDLE);
    this.lastTimelineSecond = null;
  }

  /**
   * Update active thresholds when calibration or settings change.
   * @param {Object} params
   */
  configure(params = {}) {
    this.activeThresholds = computeActiveThresholds(params);
    if (this.activeThresholds.gazeBounds) {
      this.gazeTracker.setBounds(this.activeThresholds.gazeBounds);
    }
    if (params.manualReadingMode !== undefined) {
      this.manualReadingMode = !!params.manualReadingMode;
    }
  }

  _smooth(buffer, value) {
    buffer.push(value);
    if (buffer.length > this.windowSize) {
      buffer.shift();
    }
    const sum = buffer.reduce((acc, curr) => acc + curr, 0);
    return sum / buffer.length;
  }

  /**
   * Update engine with current frame metrics.
   * 
   * @param {Object} input
   * @param {number} input.ear - Raw EAR
   * @param {number} input.yaw - Raw Yaw (degrees)
   * @param {number} input.pitch - Raw Pitch (degrees)
   * @param {number} [input.mar] - Mouth Aspect Ratio
   * @param {Array} [input.landmarks] - 478 MediaPipe landmarks (for gaze)
   * @param {boolean} input.faceFound - Face visibility boolean
   * @param {Object|null} [input.phone] - Phone detection result: { state: 'none'|'visible_idle'|'in_use', confidence, allowed } or null
   * @param {Object|null} [input.web] - Web companion result: { category: 'study'|'mixed'|'offtask'|'neutral', allowed } or null
   * @param {number} [nowMs] - Timestamp (performance.now())
   * @returns {Object} Complete session state snapshot
   */
  update({ ear, yaw, pitch, mar = 0.2, landmarks = null, faceFound, phone = null, web = null, bookDetected = null }, nowMs = performance.now()) {
    // 1. Delta Time
    let deltaSec = 0;
    if (this.lastUpdateTime !== null) {
      deltaSec = Math.max(0, (nowMs - this.lastUpdateTime) / 1000);
      if (deltaSec > 1.5) deltaSec = 0.05; // Guard against tab sleep leaps
    }
    this.lastUpdateTime = nowMs;

    // 2. Relative Head Pose (Relative to calibrated neutral sitting posture)
    const relativeYaw = faceFound ? yaw - this.activeThresholds.neutralYaw : 0;
    const relativePitch = faceFound ? pitch - this.activeThresholds.neutralPitch : 0;

    // 3. Moving Average Smoothing
    const smoothedRawEAR = faceFound ? this._smooth(this.earBuffer, ear) : 0;
    const smoothedYaw = faceFound ? this._smooth(this.yawBuffer, relativeYaw) : 0;
    const smoothedPitch = faceFound ? this._smooth(this.pitchBuffer, relativePitch) : 0;
    const smoothedMAR = faceFound ? this._smooth(this.marBuffer, mar) : 0.2;

    // 4. Reading/Writing Mode Evaluation (Studying Notes or Books)
    // Auto condition: relative pitch tilted down 15°-45°, yaw within normal range, face stable.
    // When object detector is active (bookDetected !== null), require a book in frame to enter auto Reading Mode
    // so bowing head at an empty table does NOT falsely trigger Reading Mode.
    const isAutoReadingPitch = smoothedPitch >= READING_PITCH_MIN && smoothedPitch <= READING_PITCH_MAX;
    const isYawStableForReading = Math.abs(smoothedYaw) <= this.activeThresholds.yawLimit;
    const isBookPresentOrDetectorOff = bookDetected === null || bookDetected === undefined || bookDetected === true;
    const isAutoReadingActive = faceFound && isAutoReadingPitch && isYawStableForReading && isBookPresentOrDetectorOff;

    const isReadingMode = this.manualReadingMode || isAutoReadingActive;

    if (isReadingMode) {
      if (this.readingModeStartTime === null) {
        this.readingModeStartTime = nowMs;
      }
    } else {
      this.readingModeStartTime = null;
    }

    const readingDurationS = this.readingModeStartTime ? (nowMs - this.readingModeStartTime) / 1000 : 0;
    const isReadingLimitExceeded = readingDurationS >= READING_MAX_AUTO_SECONDS;

    // 5. Pitch-Compensated EAR (avoids camera angle eyelid foreshortening)
    const effectiveEAR = faceFound ? getCompensatedEAR(smoothedRawEAR, smoothedPitch) : 0;
    const currentThreshold = this.activeThresholds.earThreshold;

    // 6. Nodding-Off Detection (Fast pitch drop velocity + eye closure)
    let isNoddingOff = false;
    if (faceFound && this.lastPitch !== null && this.lastPitchTimestamp !== null) {
      const dt = (nowMs - this.lastPitchTimestamp) / 1000;
      if (dt > 0.03 && dt < 0.5) {
        const pitchVelocity = (relativePitch - this.lastPitch) / dt; // positive = head snapping down
        if (pitchVelocity >= NODDING_OFF_VELOCITY && smoothedRawEAR < currentThreshold) {
          isNoddingOff = true;
          this.isNoddingOff = true;
        }
      }
    }
    this.lastPitch = relativePitch;
    this.lastPitchTimestamp = nowMs;

    // 7. Update Sub-Monitors
    // a) PERCLOS & Microsleep
    const perclosData = this.perclosMonitor.addSample(nowMs, effectiveEAR, currentThreshold);

    // b) Yawn Detector
    const yawnData = this.yawnDetector.update(nowMs, smoothedMAR, this.activeThresholds.yawnThreshold);

    // c) Gaze Tracker
    const gazeData = landmarks
      ? this.gazeTracker.update(nowMs, landmarks, smoothedYaw)
      : { gazeH: 0.5, gazeV: 0.5, isOnScreen: true, isGazeDistracted: false, isValid: false };

    // Phone distraction flags (used both for reading-mode suppression and priority 2 distraction)
    const isPhoneAllowed = Boolean(phone && (phone.allowed || phone.isAllowed));
    const isPhoneInUse = Boolean(phone && phone.state === 'in_use' && !isPhoneAllowed);
    const isLookingAtVisiblePhone = Boolean(
      phone &&
      phone.state === 'visible_idle' &&
      !isPhoneAllowed &&
      faceFound &&
      (gazeData.isGazeDistracted || smoothedPitch > 10 || Math.abs(smoothedYaw) > 15)
    );
    const isPhoneDistracted = isPhoneInUse || isLookingAtVisiblePhone;

    // 8. Continuous Eye Closure Tracking
    const isEyesClosed = faceFound && (effectiveEAR < currentThreshold || smoothedRawEAR < currentThreshold * 0.85);
    let continuousClosureS = 0;

    if (isEyesClosed) {
      if (this.eyesClosedStartTime === null) {
        this.eyesClosedStartTime = nowMs;
      }
      continuousClosureS = (nowMs - this.eyesClosedStartTime) / 1000;
    } else {
      // Check if a completed natural blink occurred
      if (this.eyesClosedStartTime !== null) {
        const closedDuration = (nowMs - this.eyesClosedStartTime) / 1000;
        if (closedDuration >= MIN_BLINK_DURATION_S && closedDuration <= MAX_BLINK_DURATION_S) {
          this.blinkCount += 1;
          this.perclosMonitor.recordBlink(nowMs, closedDuration);
        }
        this.eyesClosedStartTime = null;
      }
      this.isNoddingOff = false;
    }

    // 9. State Determination with Strict Priority Ladder:
    // Priority: Drowsy > Distracted > Focused
    let candidateState = ATTENTION_STATES.FOCUSED;
    const reasons = [];

    // --- PRIORITY 1: DROWSINESS ---
    const isClosureDrowsy = continuousClosureS >= this.activeThresholds.drowsySeconds;
    const isPerclosDrowsy = perclosData.perclosLevel === 'drowsy_risk';
    const isMicrosleep = perclosData.isMicrosleep;

    if (faceFound && (isClosureDrowsy || isMicrosleep || isPerclosDrowsy || isNoddingOff)) {
      candidateState = ATTENTION_STATES.DROWSY;

      if (isClosureDrowsy) reasons.push(`Eyes closed ${continuousClosureS.toFixed(1)}s`);
      if (isMicrosleep) reasons.push(`Microsleep detected (${perclosData.currentClosureDuration}s)`);
      if (isPerclosDrowsy) reasons.push(`High PERCLOS (${perclosData.perclos}%)`);
      if (isNoddingOff) reasons.push('Head drop / nodding-off pattern detected');
    }

    // --- PRIORITY 2: DISTRACTION (Only if not already Drowsy) ---
    if (candidateState !== ATTENTION_STATES.DROWSY) {
      // --- PHONE IN USE / LOOKING AT PHONE (overrides reading mode for distraction) ---
      if (isPhoneDistracted) {
        candidateState = ATTENTION_STATES.DISTRACTED;
        reasons.push('ফোন ব্যবহার হচ্ছে / Phone in use');
      } else if (web && web.category === 'offtask' && !web.allowed) {
        candidateState = ATTENTION_STATES.DISTRACTED;
        reasons.push('অফ-টাস্ক ব্রাউজিং / Off-task browsing');
      } else {
      if (!faceFound) {
        if (this.noFaceStartTime === null) {
          this.noFaceStartTime = nowMs;
        }
        const noFaceDuration = (nowMs - this.noFaceStartTime) / 1000;
        if (noFaceDuration >= NO_FACE_SECONDS) {
          candidateState = ATTENTION_STATES.DISTRACTED;
          reasons.push(`Face not detected for ${noFaceDuration.toFixed(1)}s`);
        }
      } else {
        this.noFaceStartTime = null;

        // In Reading/Writing mode, downward pitch is expected and NOT distraction!
        const isHeadTurnedAway =
          Math.abs(smoothedYaw) > this.activeThresholds.yawLimit ||
          (!isReadingMode && Math.abs(smoothedPitch) > this.activeThresholds.pitchLimit);

        const isGazeDistracted = !isReadingMode && gazeData.isGazeDistracted;

        if (isHeadTurnedAway || isGazeDistracted) {
          if (this.distractedStartTime === null) {
            this.distractedStartTime = nowMs;
          }
          const distractedDuration = (nowMs - this.distractedStartTime) / 1000;
          if (distractedDuration >= this.activeThresholds.distractSeconds) {
            candidateState = ATTENTION_STATES.DISTRACTED;
            if (isHeadTurnedAway) {
              reasons.push(Math.abs(smoothedYaw) > this.activeThresholds.yawLimit ? `Head turned ${Math.abs(smoothedYaw)}°` : `Head tilt ${Math.abs(smoothedPitch)}°`);
            }
            if (isGazeDistracted) {
              reasons.push('Eyes looking off-screen');
            }
          }
        } else {
          this.distractedStartTime = null;
        }

        // Long reading reminder
        if (isReadingLimitExceeded && candidateState === ATTENTION_STATES.FOCUSED) {
          reasons.push('Long reading session (10m+) - Remember to stretch');
        }
      }
      } // end else (no phone in_use)
    }

    // --- PRIORITY 3: FOCUSED ---
    if (candidateState === ATTENTION_STATES.FOCUSED && reasons.length === 0) {
      if (isReadingMode) {
        reasons.push('Reading / Writing posture optimal');
      } else {
        reasons.push('Engaged & Attentive');
      }
    }

    this.currentState = candidateState;

    // 10. Multi-Factor Fatigue Level Calculation (0 to 3)
    let fatigue = FATIGUE_LEVELS.ALERT;
    if (perclosData.perclosLevel === 'tired' || yawnData.isYawnFatigue || perclosData.isBlinkDurationProlonged) {
      fatigue = FATIGUE_LEVELS.TIRED;
    }
    if (perclosData.perclosLevel === 'drowsy_risk' || perclosData.recentMicrosleep) {
      fatigue = FATIGUE_LEVELS.DROWSY_RISK;
    }
    if (candidateState === ATTENTION_STATES.DROWSY && (perclosData.perclos > 40 || perclosData.recentMicrosleep)) {
      fatigue = FATIGUE_LEVELS.EXHAUSTED;
    }

    // 11. Accumulate Session Metrics & Streaks
    if (deltaSec > 0) {
      this.totalActiveTime += deltaSec;
      if (this.timeInState[this.currentState] !== undefined) {
        this.timeInState[this.currentState] += deltaSec;
      }

      // Accumulate phone-in-use time (not allowed)
      if (isPhoneDistracted) {
        this.timeInState.phone += deltaSec;
      }

      if (this.currentState === ATTENTION_STATES.FOCUSED) {
        this.currentFocusStreak += deltaSec;
        if (this.currentFocusStreak > this.bestFocusStreak) {
          this.bestFocusStreak = this.currentFocusStreak;
        }
      } else {
        this.currentFocusStreak = 0;
      }

      if (this.totalActiveTime > 0) {
        const focusedRatio = this.timeInState[ATTENTION_STATES.FOCUSED] / this.totalActiveTime;
        this.focusScore = Math.max(0, Math.min(100, Math.round(focusedRatio * 100)));
      }
    }

    // 12. 60-Second Rolling Timeline (1 slot per second)
    const currentSecondFloor = Math.floor(nowMs / 1000);
    if (this.lastTimelineSecond === null || currentSecondFloor > this.lastTimelineSecond) {
      this.lastTimelineSecond = currentSecondFloor;
      this.timeline.push(this.currentState);
      if (this.timeline.length > STATE_TIMELINE_SECONDS) {
        this.timeline.shift();
      }
    }

    return {
      state: this.currentState,
      reasons,
      fatigueLevel: fatigue,
      activeMode: isReadingMode ? 'reading' : 'normal',
      isReadingMode,
      readingDurationS: Math.round(readingDurationS),

      // Telemetry
      rawEAR: Math.round(smoothedRawEAR * 1000) / 1000,
      smoothedEAR: Math.round(effectiveEAR * 1000) / 1000,
      earThreshold: currentThreshold,
      relativeYaw: Math.round(smoothedYaw * 10) / 10,
      relativePitch: Math.round(smoothedPitch * 10) / 10,
      rawYaw: Math.round((smoothedYaw + this.activeThresholds.neutralYaw) * 10) / 10,
      rawPitch: Math.round((smoothedPitch + this.activeThresholds.neutralPitch) * 10) / 10,
      mar: Math.round(smoothedMAR * 100) / 100,

      // PERCLOS & Blinks
      perclos: perclosData.perclos,
      perclosLevel: perclosData.perclosLevel,
      blinkRatePerMin: perclosData.blinkRatePerMin,
      avgBlinkDurationS: perclosData.avgBlinkDurationS,
      isMicrosleep: perclosData.isMicrosleep,
      blinkCount: this.blinkCount,

      // Yawns
      sessionYawnCount: yawnData.sessionYawnCount,
      isYawning: yawnData.isYawning,
      yawnDuration: yawnData.currentYawnDuration,

      // Gaze
      gazeH: gazeData.gazeH,
      gazeV: gazeData.gazeV,
      isGazeOnScreen: gazeData.isOnScreen,
      isGazeDistracted: gazeData.isGazeDistracted,

      // Overall Score & Streaks
      focusScore: this.focusScore,
      focusStreak: Math.round(this.currentFocusStreak),
      bestFocusStreak: Math.round(this.bestFocusStreak),
      totalActiveTime: Math.round(this.totalActiveTime),
      timeInState: {
        focused: Math.round(this.timeInState[ATTENTION_STATES.FOCUSED]),
        distracted: Math.round(this.timeInState[ATTENTION_STATES.DISTRACTED]),
        drowsy: Math.round(this.timeInState[ATTENTION_STATES.DROWSY]),
      },
      timeline: [...this.timeline],
      faceFound,
      phoneState: phone ? phone.state : 'none',
      phoneSeconds: Math.round(this.timeInState.phone || 0),
    };
  }
}
