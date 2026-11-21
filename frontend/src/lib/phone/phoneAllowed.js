const MODE_DURATIONS = {
  off: null,
  '5min': 5 * 60 * 1000,
  '15min': 15 * 60 * 1000,
  until_end: Infinity,
};

const VALID_MODES = new Set(Object.keys(MODE_DURATIONS));

export class PhoneAllowed {
  /**
   * @param {object} opts
   * @param {() => number} opts.clock  - returns current time in ms (default: Date.now)
   */
  constructor({ clock = () => Date.now() } = {}) {
    this._clock = clock;
    this._mode = 'off';
    this._startMs = null;
    this._events = []; // log of mode changes / expirations
  }

  // ── private ──────────────────────────────────────────────────────────────

  _durationMs(mode) {
    return MODE_DURATIONS[mode] ?? null;
  }

  _record(event) {
    this._events.push({ ...event, ts: this._clock() });
  }

  // ── public API ────────────────────────────────────────────────────────────

  /**
   * Set the allowance mode.
   * @param {'off'|'5min'|'15min'|'until_end'} mode
   * @param {number} [nowMs]
   */
  setMode(mode, nowMs) {
    if (!VALID_MODES.has(mode)) {
      throw new Error(`Invalid mode: ${mode}. Must be one of ${[...VALID_MODES].join(', ')}`);
    }
    const now = nowMs ?? this._clock();
    this._mode = mode;
    this._startMs = mode === 'off' ? null : now;
    this._record({ type: 'set', mode });
  }

  /**
   * True if currently within an allowed window.
   */
  get isAllowed() {
    if (this._mode === 'off' || this._startMs === null) return false;
    const dur = this._durationMs(this._mode);
    if (dur === null) return false;
    if (dur === Infinity) return true;
    return this._clock() - this._startMs < dur;
  }

  /** Current mode string. */
  get mode() {
    return this._mode;
  }

  /**
   * Check whether the allowance window has just expired.
   * Call once per tick (e.g., every second).
   * @param {number} [nowMs]
   * @returns {{type:'expired', mode:string, startMs:number}|null}  event if just expired
   */
  checkExpiry(nowMs) {
    if (this._mode === 'off' || this._startMs === null) return null;
    const dur = this._durationMs(this._mode);
    if (dur === null || dur === Infinity) return null;

    const now = nowMs ?? this._clock();
    if (now - this._startMs >= dur) {
      const expiredMode = this._mode;
      const expiredStart = this._startMs;
      // Auto-expire
      this._mode = 'off';
      this._startMs = null;
      const event = { type: 'expired', mode: expiredMode, startMs: expiredStart };
      this._record(event);
      return event;
    }
    return null;
  }

  /**
   * All recorded events (chronological).
   * @returns {Array<{type:string, ts:number, [key:string]:any}>}
   */
  get events() {
    return [...this._events];
  }

  reset() {
    this._mode = 'off';
    this._startMs = null;
    this._events = [];
  }
}
