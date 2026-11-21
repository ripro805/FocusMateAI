import {
  TARGET_CADENCE_HZ,
  LOW_POWER_CADENCE_HZ,
  STEP_DOWN_P95_MS,
  STEP_DOWN_LOW_P95_MS,
  STEP_UP_P95_MS,
  LOW_MEMORY_GB,
} from './constants.js';

const HISTORY_SIZE = 20;
const BATTERY_LOW = 0.15;
const FACE_FPS_MIN = 5;

/** Computes the p95 of an array of numbers (sorted copy). */
function computeP95(arr) {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = Math.ceil(0.95 * sorted.length) - 1;
  return sorted[Math.max(0, idx)];
}

export class AdaptiveRateController {
  /**
   * @param {object} opts
   * @param {() => number} opts.clock     - returns current time in ms
   * @param {boolean}      opts.lowPowerMode
   */
  constructor({ clock = () => performance.now(), lowPowerMode = false } = {}) {
    this._clock = clock;
    this._history = []; // rolling last 20 inference durations
    this._hz = TARGET_CADENCE_HZ;
    this._lastFireMs = -Infinity;

    // Pause conditions
    this._tabHidden = false;
    this._faceFps = Infinity;
    this._batteryLevel = 1.0;
    this._lowPowerMode = lowPowerMode;

    // Auto-disable on low memory
    this._disabled = this._checkMemory();
  }

  // ── private ──────────────────────────────────────────────────────────────

  _checkMemory() {
    if (typeof navigator !== 'undefined' && navigator.deviceMemory !== undefined) {
      return navigator.deviceMemory <= LOW_MEMORY_GB;
    }
    return false;
  }

  get _isPaused() {
    return (
      this._tabHidden ||
      this._lowPowerMode ||
      this._batteryLevel < BATTERY_LOW ||
      this._faceFps < FACE_FPS_MIN
    );
  }

  _adaptHz() {
    const p = this.p95Ms;
    if (p === 0) return; // not enough data yet

    if (this._hz > 2 && p > STEP_DOWN_P95_MS) {
      this._hz = 2;
    } else if (this._hz > LOW_POWER_CADENCE_HZ && p > STEP_DOWN_LOW_P95_MS) {
      this._hz = LOW_POWER_CADENCE_HZ;
    } else if (this._hz < TARGET_CADENCE_HZ && p < STEP_UP_P95_MS) {
      this._hz = Math.min(TARGET_CADENCE_HZ, this._hz + 1);
    }
  }

  // ── public API ────────────────────────────────────────────────────────────

  /**
   * Returns true if a new inference should be fired right now.
   * @param {number} nowMs
   */
  shouldInfer(nowMs) {
    if (this._disabled || this._isPaused) return false;
    const intervalMs = 1000 / this._hz;
    if (nowMs - this._lastFireMs >= intervalMs) {
      this._lastFireMs = nowMs;
      return true;
    }
    return false;
  }

  /**
   * Record the actual wall-time duration of an inference.
   * @param {number} durationMs
   */
  recordInference(durationMs) {
    this._history.push(durationMs);
    if (this._history.length > HISTORY_SIZE) {
      this._history.shift();
    }
    this._adaptHz();
  }

  /** Signal tab visibility. */
  setTabHidden(hidden) {
    this._tabHidden = !!hidden;
  }

  /**
   * Signal current face-detection FPS.
   * @param {number} fps
   */
  setFaceFps(fps) {
    this._faceFps = fps;
  }

  /**
   * Signal battery level.
   * @param {number} level  0.0 – 1.0
   */
  setBattery(level) {
    this._batteryLevel = level;
  }

  /**
   * Signal OS low-power mode.
   * @param {boolean} enabled
   */
  setLowPowerMode(enabled) {
    this._lowPowerMode = !!enabled;
  }

  /** Current cadence in Hz. */
  get currentHz() {
    return this._hz;
  }

  /** True if auto-disabled due to low device memory. */
  get isDisabled() {
    return this._disabled;
  }

  /** p95 of recent inference times in ms (0 if no data). */
  get p95Ms() {
    return computeP95(this._history);
  }
}
