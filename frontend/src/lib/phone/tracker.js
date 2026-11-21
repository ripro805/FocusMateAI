import {
  EMA_ALPHA,
  IOU_ASSOCIATE_THRESHOLD,
  CENTROID_ASSOCIATE_PX,
  MAX_TRACKS,
  VISIBLE_K,
  VISIBLE_M,
  DISAPPEAR_SECONDS,
} from './constants.js';

let _nextId = 1;

/** Compute IoU of two boxes {x,y,w,h} in relative coords 0-1. */
function iou(a, b) {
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

/** Euclidean centroid distance (relative coords → pixel scale via refDim=1). */
function centroidDist(a, b) {
  const acx = a.x + a.w / 2;
  const acy = a.y + a.h / 2;
  const bcx = b.x + b.w / 2;
  const bcy = b.y + b.h / 2;
  return Math.hypot(acx - bcx, acy - bcy);
}

/**
 * Centroid distance in absolute pixels given frame dimensions.
 * We store centroids in relative coords so we convert on the fly.
 */
function centroidDistPx(aBox, bBox, fw, fh) {
  const acx = (aBox.x + aBox.w / 2) * fw;
  const acy = (aBox.y + aBox.h / 2) * fh;
  const bcx = (bBox.x + bBox.w / 2) * fw;
  const bcy = (bBox.y + bBox.h / 2) * fh;
  return Math.hypot(acx - bcx, acy - bcy);
}

export class PhoneTracker {
  /**
   * @param {object} opts
   * @param {() => number} opts.clock
   */
  constructor({ clock = () => performance.now() } = {}) {
    this._clock = clock;
    this._tracks = []; // internal track objects
    this._frameDims = { w: 1, h: 1 }; // updated per update() call
  }

  // ── private ──────────────────────────────────────────────────────────────

  _makeCentroid(box) {
    return { x: box.x + box.w / 2, y: box.y + box.h / 2 };
  }

  /**
   * Greedy IoU-first association. Returns array of {trackIdx, detIdx}.
   */
  _associate(detections) {
    const matched = [];
    const usedTracks = new Set();
    const usedDets = new Set();
    const { w: fw, h: fh } = this._frameDims;

    // Phase 1: IoU
    for (let d = 0; d < detections.length; d++) {
      let bestIou = IOU_ASSOCIATE_THRESHOLD;
      let bestT = -1;
      for (let t = 0; t < this._tracks.length; t++) {
        if (usedTracks.has(t)) continue;
        const score = iou(this._tracks[t].box, detections[d].box);
        if (score > bestIou) {
          bestIou = score;
          bestT = t;
        }
      }
      if (bestT >= 0) {
        matched.push({ trackIdx: bestT, detIdx: d });
        usedTracks.add(bestT);
        usedDets.add(d);
      }
    }

    // Phase 2: centroid fallback for unmatched
    for (let d = 0; d < detections.length; d++) {
      if (usedDets.has(d)) continue;
      let bestDist = CENTROID_ASSOCIATE_PX;
      let bestT = -1;
      for (let t = 0; t < this._tracks.length; t++) {
        if (usedTracks.has(t)) continue;
        const dist = centroidDistPx(this._tracks[t].box, detections[d].box, fw, fh);
        if (dist < bestDist) {
          bestDist = dist;
          bestT = t;
        }
      }
      if (bestT >= 0) {
        matched.push({ trackIdx: bestT, detIdx: d });
        usedTracks.add(bestT);
        usedDets.add(d);
      }
    }

    return { matched, unmatchedTracks: [...this._tracks.keys()].filter(i => !usedTracks.has(i)), unmatchedDets: [...detections.keys()].filter(i => !usedDets.has(i)) };
  }

  // ── public API ────────────────────────────────────────────────────────────

  /**
   * Update tracker with new detections.
   * @param {Array<{box:{x,y,w,h}, score:number}>} detections  - relative coords 0-1
   * @param {number} nowMs
   * @param {{w:number,h:number}} [frameDims]
   * @returns {Array<{id,box,emaConf,isVisible,isNew}>}
   */
  update(detections, nowMs, frameDims) {
    if (frameDims) this._frameDims = frameDims;

    const { matched, unmatchedDets } = this._associate(detections);

    // Update matched tracks
    for (const { trackIdx, detIdx } of matched) {
      const tr = this._tracks[trackIdx];
      const det = detections[detIdx];
      tr.box = det.box;
      tr.centroid = this._makeCentroid(det.box);
      tr.emaConf = EMA_ALPHA * det.score + (1 - EMA_ALPHA) * tr.emaConf;
      tr.lastSeenMs = nowMs;
      tr.totalSamples++;
      tr.recentDetections.push(1);
      if (tr.recentDetections.length > VISIBLE_M) tr.recentDetections.shift();
      tr.visibleCount = tr.recentDetections.filter(Boolean).length;
      tr.isVisible = tr.visibleCount >= VISIBLE_K;
      tr.isNew = false;
    }

    // Create new tracks for unmatched detections (up to MAX_TRACKS)
    for (const detIdx of unmatchedDets) {
      if (this._tracks.length >= MAX_TRACKS) break;
      const det = detections[detIdx];
      this._tracks.push({
        id: _nextId++,
        box: det.box,
        centroid: this._makeCentroid(det.box),
        emaConf: det.score,
        lastSeenMs: nowMs,
        totalSamples: 1,
        recentDetections: [1],
        visibleCount: 1,
        isVisible: false, // needs K of M
        isNew: true,
      });
    }

    // Mark unmatched existing tracks as missed this frame
    for (const tr of this._tracks) {
      if (!matched.some(m => this._tracks[m.trackIdx] === tr) && !unmatchedDets.some((_, i) => this._tracks[this._tracks.length - unmatchedDets.length + i] === tr)) {
        // This track was not updated this frame
        // We detect "not updated" by checking if lastSeenMs didn't just get set
      }
    }

    // Simpler: mark every track that wasn't in matched set
    const updatedIds = new Set(matched.map(m => this._tracks[m.trackIdx].id));
    for (const tr of this._tracks) {
      if (!updatedIds.has(tr.id) && !tr.isNew) {
        tr.recentDetections.push(0);
        if (tr.recentDetections.length > VISIBLE_M) tr.recentDetections.shift();
        tr.visibleCount = tr.recentDetections.filter(Boolean).length;
        tr.isVisible = tr.visibleCount >= VISIBLE_K;
      }
    }

    this.prune(nowMs);

    return this._tracks.map(tr => ({
      id: tr.id,
      box: tr.box,
      centroid: tr.centroid,
      emaConf: tr.emaConf,
      isVisible: tr.isVisible,
      visible: tr.isVisible,
      isNew: tr.isNew,
    }));
  }

  /**
   * Remove tracks that have not been seen for DISAPPEAR_SECONDS.
   * @param {number} nowMs
   */
  prune(nowMs) {
    const cutoffMs = DISAPPEAR_SECONDS * 1000;
    this._tracks = this._tracks.filter(tr => nowMs - tr.lastSeenMs < cutoffMs);
  }

  get trackCount() {
    return this._tracks.length;
  }

  /** All current internal tracks (read-only snapshot). */
  get tracks() {
    return this._tracks.map(tr => ({
      id: tr.id,
      box: tr.box,
      centroid: tr.centroid,
      emaConf: tr.emaConf,
      isVisible: tr.isVisible,
      visible: tr.isVisible,
      isNew: tr.isNew,
    }));
  }

  reset() {
    this._tracks = [];
  }
}
