import {
  IN_USE_CONF_THRESHOLD,
  IN_USE_BOX_MOTION_PX,
  IN_USE_BOX_AREA_FRACTION,
  IN_USE_ASPECT_MIN,
  IN_USE_ASPECT_MAX,
  IN_USE_SECONDS,
  OUT_SECONDS,
  IDLE_TIP_AFTER_MIN,
  SENSITIVITY_PRESETS,
} from './constants.js';

/** Intersection-over-Union of two {x,y,w,h} boxes in the same coordinate space. */
function boxIou(a, b) {
  const ax2 = a.x + a.w;
  const ay2 = a.y + a.h;
  const bx2 = b.x + b.w;
  const by2 = b.y + b.h;
  const ix = Math.max(0, Math.min(ax2, bx2) - Math.max(a.x, b.x));
  const iy = Math.max(0, Math.min(ay2, by2) - Math.max(a.y, b.y));
  const inter = ix * iy;
  if (inter === 0) return 0;
  const union = a.w * a.h + b.w * b.h - inter;
  return union <= 0 ? 0 : inter / union;
}

export class PhoneUsage {
  /**
   * @param {object} opts
   * @param {() => number} opts.clock
   * @param {'low'|'medium'|'high'} opts.sensitivity
   */
  constructor({ clock = () => performance.now(), sensitivity = 'medium' } = {}) {
    this._clock = clock;
    this._sensitivity = sensitivity;

    // State machine
    this._state = 'none'; // 'none' | 'visible_idle' | 'in_use'

    // Hysteresis timers (ms timestamps)
    this._inUseCandidateMs = null;  // when we first saw in-use signals
    this._outCandidateMs = null;    // when we first stopped seeing in-use signals

    // Idle tip tracking
    this._idleStartMs = null;
    this._tipDismissed = false;
    this._tipNeeded = false;

    // Per-track motion history: trackId → {lastCentroid, lastMs}
    this._motionHistory = new Map();
  }

  // ── private ──────────────────────────────────────────────────────────────

  _preset() {
    return SENSITIVITY_PRESETS[this._sensitivity] ?? SENSITIVITY_PRESETS.medium;
  }

  /**
   * Evaluate in-use triggers for a single track.
   * Returns { triggered: boolean, reasons: string[] }
   */
  _evalTriggers(track, frameDims, faceBox, nowMs) {
    const { w: fw, h: fh } = frameDims;
    const { box, emaConf } = track;
    const preset = this._preset();
    const reasons = [];

    // 1. EMA confidence
    const confThresh = IN_USE_CONF_THRESHOLD * preset.confMult;
    if (emaConf > confThresh) reasons.push('conf');

    // 2. Centroid motion
    const motionThresh = IN_USE_BOX_MOTION_PX * preset.motionMult;
    const hist = this._motionHistory.get(track.id);
    if (hist) {
      const dtSec = (nowMs - hist.lastMs) / 1000;
      if (dtSec > 0) {
        const dcx = (box.x + box.w / 2 - hist.lastCentroid.x) * fw;
        const dcy = (box.y + box.h / 2 - hist.lastCentroid.y) * fh;
        const speedPx = Math.hypot(dcx, dcy) / dtSec;
        if (speedPx > motionThresh) reasons.push('motion');
      }
    }
    this._motionHistory.set(track.id, {
      lastCentroid: { x: box.x + box.w / 2, y: box.y + box.h / 2 },
      lastMs: nowMs,
    });

    // 3. Box area
    const areaFraction = box.w * box.h;
    const areaThresh = IN_USE_BOX_AREA_FRACTION * preset.areaMult;
    if (areaFraction > areaThresh) reasons.push('area');

    // 4. Aspect ratio (w/h of absolute pixels)
    let isDisqualified = false;
    const absW = box.w * fw;
    const absH = box.h * fh;
    if (absH > 0) {
      const aspect = absW / absH;
      if (aspect < IN_USE_ASPECT_MIN || aspect > IN_USE_ASPECT_MAX) {
        isDisqualified = true;
      }
    }

    // 5. Face overlap: only disqualify if box covers most of the face (e.g., glasses/hand on face),
    // allowing phones held near chin/lower face to still be detected as in-use
    if (faceBox) {
      const overlap = boxIou(box, faceBox);
      if (overlap > 0.45) {
        isDisqualified = true;
      }
    }

    const triggered = !isDisqualified && reasons.length > 0;
    return { triggered, reasons: triggered ? reasons : [] };
  }

  // ── public API ────────────────────────────────────────────────────────────

  /**
   * Update usage state.
   * @param {Array<{id,box,emaConf,isVisible}>} tracks
   * @param {{w:number,h:number}} frameDims
   * @param {{x,y,w,h}|null} faceBox  relative coords 0-1
   * @param {number} nowMs
   * @returns {{state:string, confidence:number, reasons:string[], isTipNeeded:boolean}}
   */
  update(tracks, frameDims, faceBox, nowMs) {
    const visibleTracks = tracks.filter(t => t.isVisible ?? t.visible);
    const hasVisible = visibleTracks.length > 0;

    // Evaluate in-use triggers across all visible tracks
    let anyInUseTrigger = false;
    const allReasons = new Set();
    let bestConf = 0;

    for (const track of visibleTracks) {
      const { triggered, reasons } = this._evalTriggers(track, frameDims, faceBox, nowMs);
      if (triggered) anyInUseTrigger = true;
      reasons.forEach(r => allReasons.add(r));
      if (track.emaConf > bestConf) bestConf = track.emaConf;
    }

    // ── State machine ─────────────────────────────────────────────────────

    if (!hasVisible) {
      // No phone visible → reset toward 'none'
      if (this._state === 'in_use') {
        if (this._outCandidateMs === null) this._outCandidateMs = nowMs;
        if (nowMs - this._outCandidateMs >= OUT_SECONDS * 1000) {
          this._state = 'none';
          this._outCandidateMs = null;
        }
      } else {
        this._state = 'none';
        this._outCandidateMs = null;
      }
      this._inUseCandidateMs = null;
      this._idleStartMs = null;
      this._tipNeeded = false;

    } else if (!anyInUseTrigger) {
      // Phone visible but idle
      if (this._state === 'in_use') {
        if (this._outCandidateMs === null) this._outCandidateMs = nowMs;
        if (nowMs - this._outCandidateMs >= OUT_SECONDS * 1000) {
          this._state = 'visible_idle';
          this._outCandidateMs = null;
        }
      } else {
        this._state = 'visible_idle';
        this._outCandidateMs = null;
      }
      this._inUseCandidateMs = null;

      // Idle tip timer
      if (this._idleStartMs === null) this._idleStartMs = nowMs;
      const idleMinutes = (nowMs - this._idleStartMs) / 60000;
      if (idleMinutes >= IDLE_TIP_AFTER_MIN && !this._tipDismissed) {
        this._tipNeeded = true;
      }

    } else {
      // In-use signal detected
      if (this._state !== 'in_use') {
        if (this._inUseCandidateMs === null) this._inUseCandidateMs = nowMs;
        if (nowMs - this._inUseCandidateMs >= IN_USE_SECONDS * 1000) {
          this._state = 'in_use';
          this._inUseCandidateMs = null;
        } else {
          // Stay in current state (visible_idle or none→visible_idle)
          if (this._state === 'none') this._state = 'visible_idle';
        }
      }
      this._outCandidateMs = null;
      this._idleStartMs = null;
      this._tipNeeded = false;
    }

    this._confidence = bestConf;

    return {
      state: this._state,
      confidence: bestConf,
      reasons: [...allReasons],
      isTipNeeded: this._tipNeeded,
    };
  }

  get state() {
    return this._state;
  }

  get confidence() {
    return this._confidence || 0;
  }

  /** User dismissed the idle-on-desk tip. */
  dismissTip() {
    this._tipDismissed = true;
    this._tipNeeded = false;
  }

  reset() {
    this._state = 'none';
    this._inUseCandidateMs = null;
    this._outCandidateMs = null;
    this._idleStartMs = null;
    this._tipDismissed = false;
    this._tipNeeded = false;
    this._motionHistory.clear();
  }
}
