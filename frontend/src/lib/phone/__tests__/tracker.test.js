import { describe, it, expect, beforeEach } from 'vitest';
import { PhoneTracker } from '../tracker.js';

describe('PhoneTracker', () => {
  let tracker;
  let mockTime;

  beforeEach(() => {
    mockTime = 1000;
    tracker = new PhoneTracker({ clock: () => mockTime });
  });

  it('initializes with empty tracks', () => {
    expect(tracker.tracks).toEqual([]);
    expect(tracker.trackCount).toBe(0);
  });

  it('creates new tracks on initial detection', () => {
    const detections = [
      { box: { x: 0.2, y: 0.3, w: 0.15, h: 0.25 }, score: 0.8 },
    ];
    const tracks = tracker.update(detections, mockTime, { w: 640, h: 480 });

    expect(tracks.length).toBe(1);
    expect(tracks[0].emaConf).toBe(0.8);
    expect(tracks[0].visible).toBe(false); // needs K-of-M (2 of 3)
  });

  it('satisfies K-of-M visible hysteresis on second consistent frame', () => {
    const detections = [
      { box: { x: 0.2, y: 0.3, w: 0.15, h: 0.25 }, score: 0.85 },
    ];
    tracker.update(detections, mockTime, { w: 640, h: 480 });
    mockTime += 200;
    const tracks = tracker.update(detections, mockTime, { w: 640, h: 480 });

    expect(tracks.length).toBe(1);
    expect(tracks[0].visible).toBe(true);
  });

  it('associates detection via IoU matching', () => {
    // Frame 1
    tracker.update([{ box: { x: 0.2, y: 0.3, w: 0.15, h: 0.25 }, score: 0.8 }], mockTime, { w: 640, h: 480 });
    const firstId = tracker.tracks[0].id;

    // Frame 2: slightly shifted box (high IoU)
    mockTime += 100;
    const updated = tracker.update([{ box: { x: 0.21, y: 0.31, w: 0.15, h: 0.25 }, score: 0.85 }], mockTime, { w: 640, h: 480 });

    expect(updated.length).toBe(1);
    expect(updated[0].id).toBe(firstId);
  });

  it('expires track after disappearance timeout (2.0s)', () => {
    tracker.update([{ box: { x: 0.2, y: 0.3, w: 0.15, h: 0.25 }, score: 0.8 }], mockTime, { w: 640, h: 480 });
    expect(tracker.trackCount).toBe(1);

    // After 2.5 seconds with no detections
    mockTime += 2500;
    const tracks = tracker.update([], mockTime, { w: 640, h: 480 });

    expect(tracks.length).toBe(0);
    expect(tracker.trackCount).toBe(0);
  });

  it('caps max tracks at 2', () => {
    const detections = [
      { box: { x: 0.1, y: 0.1, w: 0.1, h: 0.2 }, score: 0.9 },
      { box: { x: 0.4, y: 0.4, w: 0.1, h: 0.2 }, score: 0.8 },
      { box: { x: 0.7, y: 0.7, w: 0.1, h: 0.2 }, score: 0.7 },
    ];
    const tracks = tracker.update(detections, mockTime, { w: 640, h: 480 });
    expect(tracks.length).toBeLessThanOrEqual(2);
  });
});
