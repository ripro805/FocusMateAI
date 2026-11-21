/**
 * FocusMate AI - Session Recorder
 * Pure JavaScript tracker for study session metrics, timeline generation, discrete events,
 * and crash recovery serialization.
 */

export const ALLOWED_EVENT_TYPES = new Set([
  'yawn',
  'microsleep',
  'nod_off',
  'alert_l1',
  'alert_l2',
  'alert_l3',
  'mode_reading_on',
  'mode_reading_off',
  'break_suggested',
  'tab_hidden',
  'tab_visible',
  'pomodoro_start',
  'pomodoro_complete',
  'break_start',
  'break_end',
  'break_skipped',
  // Module 9: Phone detection events
  'phone_start',
  'phone_end',
  'phone_allowed_on',
  'phone_allowed_off',
  // Module 10: Web Companion events
  'web_offtask_start',
  'web_offtask_end',
  'web_allowed_on',
  'web_allowed_off',
  'extension_connected',
  'extension_disconnected',
]);

const TIMELINE_MAP = {
  focused: 'F',
  reading: 'R',
  distracted: 'D',
  drowsy: 'Z',
  away: 'A',
};

export class SessionRecorder {
  constructor() {
    this.reset();
  }

  reset() {
    this.isRecording = false;
    this.startTime = null;
    this.endTime = null;
    this.lastTickTime = null;

    // Time counters in fractional seconds
    this.stateSeconds = {
      focused: 0,
      reading: 0,
      distracted: 0,
      drowsy: 0,
      away: 0,
    };

    // Streaks
    this.currentFocusStreak = 0;
    this.longestFocusStreak = 0;

    // Metrics counters
    this.blinkCount = 0;
    this.yawnCount = 0;
    this.microsleepCount = 0;
    this.alertsLevel1 = 0;
    this.alertsLevel2 = 0;
    this.alertsLevel3 = 0;

    // PERCLOS samples
    this.perclosSamples = [];
    this.maxPerclos = 0;

    // Web Companion Metrics (Module 10)
    this.webSummary = null;

    // Timeline 10-second bucket tracking
    this.timeline = '';
    this.currentBucket = {
      focused: 0,
      reading: 0,
      distracted: 0,
      drowsy: 0,
      away: 0,
      total: 0,
    };

    // Events list (max 500)
    this.events = [];

    // Module 9: Phone detection tracking
    this.phoneSeconds = 0;             // total seconds phone was in-use (not allowed)
    this.phoneCount = 0;               // distinct in-use episodes
    this.phoneDetectionActiveSeconds = 0; // seconds detector was running
    this.phoneFramesChecked = 0;       // inference calls made
    this.phoneVisibleIdleSeconds = 0;  // seconds phone was idle/visible (not in-use)
    this.phoneAllowedSeconds = 0;      // seconds phone was in allowed mode
    this.phoneModelVersion = null;     // set once on first successful inference

    // Phone episode tracking (for counting distinct episodes)
    this._phoneEpisodeActive = false;
    this._phoneEpisodeStartTime = null;
    this._pendingPhoneEpisodes = []; // {startMs, endMs} for < 3s merge logic
  }

  /**
   * Start a new recording session.
   */
  start(startTime = Date.now()) {
    this.reset();
    this.isRecording = true;
    this.startTime = startTime;
    this.lastTickTime = startTime;
  }

  /**
   * Periodic tick (called every animation frame or engine update).
   * @param {number} now - timestamp in milliseconds
   * @param {string} currentState - 'focused' | 'reading' | 'distracted' | 'drowsy' | 'away'
   * @param {object} metrics - optional live metrics { perclos, ear, mar, ... }
   * @param {object} [phone] - phone detection state { state, allowed, isDetectorActive, modelVersion }
   */
  setWebSummary(summary) {
    this.webSummary = summary || null;
  }

  tick(now = Date.now(), currentState = 'focused', metrics = null, phone = null) {
    if (!this.isRecording || !this.startTime) return;

    if (!this.lastTickTime) {
      this.lastTickTime = now;
      return;
    }

    const deltaMs = now - this.lastTickTime;
    if (deltaMs <= 0) return;

    // Cap delta at 60 seconds to avoid giant runaway if machine was suspended
    const deltaSeconds = Math.min(deltaMs / 1000, 60.0);
    this.lastTickTime = now;

    // Validate state
    const validState = this.stateSeconds.hasOwnProperty(currentState) ? currentState : 'away';

    // Accumulate total state seconds
    this.stateSeconds[validState] += deltaSeconds;

    // Focus streak tracking (reading is also considered focused study)
    if (validState === 'focused' || validState === 'reading') {
      this.currentFocusStreak += deltaSeconds;
      if (this.currentFocusStreak > this.longestFocusStreak) {
        this.longestFocusStreak = this.currentFocusStreak;
      }
    } else {
      this.currentFocusStreak = 0;
    }

    // PERCLOS tracking
    if (metrics && typeof metrics.perclos === 'number' && !isNaN(metrics.perclos)) {
      const p = Math.max(0, Math.min(1, metrics.perclos));
      this.perclosSamples.push(p);
      if (p > this.maxPerclos) {
        this.maxPerclos = p;
      }
      // Keep sample count bounded
      if (this.perclosSamples.length > 3600) {
        this.perclosSamples.shift();
      }
    }

    // Phone tracking
    if (phone && phone.isDetectorActive) {
      this.phoneDetectionActiveSeconds += deltaSeconds;
      this.phoneFramesChecked = (this.phoneFramesChecked || 0) + (phone.framesCheckedDelta || 1);
      if (phone.modelVersion && !this.phoneModelVersion) {
        this.phoneModelVersion = phone.modelVersion;
      }

      if (phone.allowed) {
        this.phoneAllowedSeconds += deltaSeconds;
      } else if (phone.state === 'in_use') {
        this.phoneSeconds += deltaSeconds;
        if (!this._phoneEpisodeActive) {
          this._phoneEpisodeActive = true;
          this.phoneCount += 1;
          this.recordEvent('phone_start', { confidence: phone.confidence || 0.8 }, now);
        }
      } else {
        if (this._phoneEpisodeActive) {
          this._phoneEpisodeActive = false;
          this.recordEvent('phone_end', null, now);
        }
        if (phone.state === 'visible_idle') {
          this.phoneVisibleIdleSeconds += deltaSeconds;
        }
      }
    }

    // Accumulate bucket seconds
    this.currentBucket[validState] += deltaSeconds;
    this.currentBucket.total += deltaSeconds;

    // If current bucket has accumulated >= 10 seconds, commit a timeline bucket
    while (this.currentBucket.total >= 10.0) {
      this.commitBucket();
      this.currentBucket.total = Math.max(0, this.currentBucket.total - 10.0);
    }
  }

  /**
   * Commit a 10s timeline character based on dominant state.
   */
  commitBucket() {
    let dominantState = 'focused';
    let maxSecs = -1;

    for (const [state, secs] of Object.entries(this.currentBucket)) {
      if (state === 'total') continue;
      if (secs > maxSecs) {
        maxSecs = secs;
        dominantState = state;
      }
    }

    const char = TIMELINE_MAP[dominantState] || 'F';
    this.timeline += char;

    // Reset bucket
    this.currentBucket = {
      focused: 0,
      reading: 0,
      distracted: 0,
      drowsy: 0,
      away: 0,
      total: 0,
    };
  }

  /**
   * Record a discrete event.
   */
  recordEvent(type, payload = null, now = Date.now()) {
    if (!this.isRecording || !this.startTime) return;
    if (!ALLOWED_EVENT_TYPES.has(type)) return;
    if (this.events.length >= 500) return; // Cap at 500 events

    const offsetSeconds = Math.max(0, Math.floor((now - this.startTime) / 1000));

    // Sanitize payload (max 1KB JSON)
    let sanitizedPayload = null;
    if (payload && typeof payload === 'object') {
      try {
        const jsonStr = JSON.stringify(payload);
        if (jsonStr.length <= 1024) {
          sanitizedPayload = payload;
        }
      } catch {
        sanitizedPayload = null;
      }
    }

    this.events.push({
      type,
      offset_seconds: offsetSeconds,
      payload: sanitizedPayload,
    });

    // Update stat counters
    if (type === 'yawn') this.yawnCount += 1;
    if (type === 'microsleep') this.microsleepCount += 1;
    if (type === 'alert_l1') this.alertsLevel1 += 1;
    if (type === 'alert_l2') this.alertsLevel2 += 1;
    if (type === 'alert_l3') this.alertsLevel3 += 1;
  }

  /**
   * Record a blink occurrence.
   */
  recordBlink() {
    if (this.isRecording) {
      this.blinkCount += 1;
    }
  }

  /**
   * Stop session recording.
   */
  stop(endTime = Date.now()) {
    if (!this.isRecording) return this.getData();

    this.endTime = endTime;
    this.isRecording = false;

    // Commit any partial bucket if session duration warrants it
    const duration = Math.max(0, Math.round((this.endTime - this.startTime) / 1000));
    const targetBuckets = Math.ceil(duration / 10);

    if (this.timeline.length < targetBuckets && this.currentBucket.total > 0) {
      this.commitBucket();
    }

    return this.getData();
  }

  /**
   * Check if session duration >= 30s.
   */
  isEligibleForSave(now = null) {
    const end = this.endTime || now || this.lastTickTime || Date.now();
    const start = this.startTime || end;
    const durationSec = Math.round((end - start) / 1000);
    return durationSec >= 30;
  }

  /**
   * Retrieve compiled session metrics.
   */
  getData(now = null) {
    const end = this.endTime || now || this.lastTickTime || Date.now();
    const start = this.startTime || end;
    const durationSeconds = Math.max(0, Math.round((end - start) / 1000));

    const avgPerclos =
      this.perclosSamples.length > 0
        ? this.perclosSamples.reduce((a, b) => a + b, 0) / this.perclosSamples.length
        : 0;

    return {
      startTime: this.startTime,
      endTime: end,
      durationSeconds,
      focusedSeconds: Math.round(this.stateSeconds.focused),
      readingSeconds: Math.round(this.stateSeconds.reading),
      distractedSeconds: Math.round(this.stateSeconds.distracted),
      drowsySeconds: Math.round(this.stateSeconds.drowsy),
      awaySeconds: Math.round(this.stateSeconds.away),
      longestFocusStreakSeconds: Math.round(this.longestFocusStreak),
      blinkCount: this.blinkCount,
      yawnCount: this.yawnCount,
      microsleepCount: this.microsleepCount,
      avgPerclos: Number(avgPerclos.toFixed(4)),
      maxPerclos: Number(this.maxPerclos.toFixed(4)),
      alertsLevel1: this.alertsLevel1,
      alertsLevel2: this.alertsLevel2,
      alertsLevel3: this.alertsLevel3,
      timeline: this.timeline,
      events: [...this.events],
      phone_seconds: this.phoneDetectionActiveSeconds > 0 ? Math.round(this.phoneSeconds) : null,
      phone_count: this.phoneDetectionActiveSeconds > 0 ? this.phoneCount : null,
      phone_detection_active_seconds: this.phoneDetectionActiveSeconds > 0 ? Math.round(this.phoneDetectionActiveSeconds) : null,
      phone_frames_checked: this.phoneDetectionActiveSeconds > 0 ? this.phoneFramesChecked : null,
      phone_visible_idle_seconds: this.phoneDetectionActiveSeconds > 0 ? Math.round(this.phoneVisibleIdleSeconds) : null,
      phone_allowed_seconds: this.phoneDetectionActiveSeconds > 0 ? Math.round(this.phoneAllowedSeconds) : null,
      phone_model_version: this.phoneDetectionActiveSeconds > 0 ? this.phoneModelVersion : null,
      web_tracking_active_seconds: this.webSummary?.web_tracking_active_seconds ?? null,
      web_study_seconds: this.webSummary?.web_study_seconds ?? null,
      web_mixed_seconds: this.webSummary?.web_mixed_seconds ?? null,
      web_offtask_seconds: this.webSummary?.web_offtask_seconds ?? null,
      web_neutral_seconds: this.webSummary?.web_neutral_seconds ?? null,
      web_outside_seconds: this.webSummary?.web_outside_seconds ?? null,
      web_hidden_distraction_seconds: this.webSummary?.web_hidden_distraction_seconds ?? null,
      web_allowed_seconds: this.webSummary?.web_allowed_seconds ?? null,
      web_tab_switches: this.webSummary?.web_tab_switches ?? null,
      web_offtask_episodes: this.webSummary?.web_offtask_episodes ?? null,
      web_nudges_shown: this.webSummary?.web_nudges_shown ?? null,
      web_nudges_dismissed: this.webSummary?.web_nudges_dismissed ?? null,
      web_counted_as_distracted: this.webSummary?.web_counted_as_distracted ?? null,
      extension_version: this.webSummary?.extension_version ?? null,
    };
  }

  /**
   * Serialize for IndexedDB crash drafts.
   */
  serialize() {
    return {
      isRecording: this.isRecording,
      startTime: this.startTime,
      endTime: this.endTime,
      lastTickTime: this.lastTickTime,
      stateSeconds: { ...this.stateSeconds },
      currentFocusStreak: this.currentFocusStreak,
      longestFocusStreak: this.longestFocusStreak,
      blinkCount: this.blinkCount,
      yawnCount: this.yawnCount,
      microsleepCount: this.microsleepCount,
      alertsLevel1: this.alertsLevel1,
      alertsLevel2: this.alertsLevel2,
      alertsLevel3: this.alertsLevel3,
      perclosSamples: this.perclosSamples.slice(-200), // persist recent samples
      maxPerclos: this.maxPerclos,
      timeline: this.timeline,
      currentBucket: { ...this.currentBucket },
      events: [...this.events],
      phoneSeconds: this.phoneSeconds,
      phoneCount: this.phoneCount,
      phoneDetectionActiveSeconds: this.phoneDetectionActiveSeconds,
      phoneFramesChecked: this.phoneFramesChecked,
      phoneVisibleIdleSeconds: this.phoneVisibleIdleSeconds,
      phoneAllowedSeconds: this.phoneAllowedSeconds,
      phoneModelVersion: this.phoneModelVersion,
    };
  }

  /**
   * Restore from serialized draft.
   */
  deserialize(data) {
    if (!data) return;
    this.isRecording = data.isRecording ?? false;
    this.startTime = data.startTime ?? null;
    this.endTime = data.endTime ?? null;
    this.lastTickTime = data.lastTickTime ?? null;
    this.stateSeconds = data.stateSeconds ? { ...data.stateSeconds } : this.stateSeconds;
    this.currentFocusStreak = data.currentFocusStreak ?? 0;
    this.longestFocusStreak = data.longestFocusStreak ?? 0;
    this.blinkCount = data.blinkCount ?? 0;
    this.yawnCount = data.yawnCount ?? 0;
    this.microsleepCount = data.microsleepCount ?? 0;
    this.alertsLevel1 = data.alertsLevel1 ?? 0;
    this.alertsLevel2 = data.alertsLevel2 ?? 0;
    this.alertsLevel3 = data.alertsLevel3 ?? 0;
    this.perclosSamples = Array.isArray(data.perclosSamples) ? [...data.perclosSamples] : [];
    this.maxPerclos = data.maxPerclos ?? 0;
    this.timeline = data.timeline ?? '';
    this.currentBucket = data.currentBucket ? { ...data.currentBucket } : this.currentBucket;
    this.events = Array.isArray(data.events) ? [...data.events] : [];
    this.phoneSeconds = data.phoneSeconds ?? 0;
    this.phoneCount = data.phoneCount ?? 0;
    this.phoneDetectionActiveSeconds = data.phoneDetectionActiveSeconds ?? 0;
    this.phoneFramesChecked = data.phoneFramesChecked ?? 0;
    this.phoneVisibleIdleSeconds = data.phoneVisibleIdleSeconds ?? 0;
    this.phoneAllowedSeconds = data.phoneAllowedSeconds ?? 0;
    this.phoneModelVersion = data.phoneModelVersion ?? null;
  }
}
