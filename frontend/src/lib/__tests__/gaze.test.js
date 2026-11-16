import { describe, it, expect, beforeEach } from 'vitest';
import { calculateGazeRatio, GazeTracker } from '../gaze.js';
import {
  IRIS_RIGHT_CENTER,
  IRIS_LEFT_CENTER,
  RIGHT_EYE_OUTER,
  RIGHT_EYE_INNER,
  LEFT_EYE_INNER,
  LEFT_EYE_OUTER,
  RIGHT_EYE_UPPER,
  RIGHT_EYE_LOWER,
  LEFT_EYE_UPPER,
  LEFT_EYE_LOWER,
} from '../constants.js';

describe('Gaze Tracking Engine (lib/gaze.js)', () => {
  // Helper to generate a mock landmarks array of 478 items
  const createMockLandmarks = (config = {}) => {
    const arr = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5, z: 0 }));

    // Right Eye corners (width 0.1, centered at x=0.35)
    arr[RIGHT_EYE_OUTER] = { x: 0.30, y: 0.40, z: 0 };
    arr[RIGHT_EYE_INNER] = { x: 0.40, y: 0.40, z: 0 };
    arr[RIGHT_EYE_UPPER] = { x: 0.35, y: 0.38, z: 0 };
    arr[RIGHT_EYE_LOWER] = { x: 0.35, y: 0.42, z: 0 };

    // Left Eye corners (width 0.1, centered at x=0.65)
    arr[LEFT_EYE_INNER] = { x: 0.60, y: 0.40, z: 0 };
    arr[LEFT_EYE_OUTER] = { x: 0.70, y: 0.40, z: 0 };
    arr[LEFT_EYE_UPPER] = { x: 0.65, y: 0.38, z: 0 };
    arr[LEFT_EYE_LOWER] = { x: 0.65, y: 0.42, z: 0 };

    // Default iris at exact center (rRatio = 0.5, lRatio = 0.5)
    arr[IRIS_RIGHT_CENTER] = {
      x: config.rIrisX ?? 0.35,
      y: config.rIrisY ?? 0.40,
      z: 0,
    };
    arr[IRIS_LEFT_CENTER] = {
      x: config.lIrisX ?? 0.65,
      y: config.lIrisY ?? 0.40,
      z: 0,
    };

    return arr;
  };

  describe('calculateGazeRatio pure calculation', () => {
    it('returns default fallback when landmarks are missing or incomplete', () => {
      expect(calculateGazeRatio(null).isValid).toBe(false);
      expect(calculateGazeRatio([]).isValid).toBe(false);
      expect(calculateGazeRatio(Array(100)).isValid).toBe(false);
    });

    it('calculates ~0.5 for centered gaze', () => {
      const landmarks = createMockLandmarks();
      const ratio = calculateGazeRatio(landmarks);

      expect(ratio.isValid).toBe(true);
      expect(ratio.gazeH).toBeCloseTo(0.5, 2);
      expect(ratio.gazeV).toBeCloseTo(0.5, 2);
    });

    it('detects leftward or rightward gaze shift', () => {
      // Iris shifted towards inner of right eye and outer of left eye
      const leftShifted = createMockLandmarks({
        rIrisX: 0.39, // closer to 0.40 (inner corner)
        lIrisX: 0.69, // closer to 0.70 (outer corner)
      });
      const ratio = calculateGazeRatio(leftShifted);
      expect(ratio.gazeH).toBeGreaterThan(0.7);
    });
  });

  describe('GazeTracker smoothing and bounds checking', () => {
    let tracker;

    beforeEach(() => {
      tracker = new GazeTracker();
    });

    it('smooths noisy jumps using exponential moving average', () => {
      const center = createMockLandmarks();
      const step1 = tracker.update(1000, center);
      expect(step1.gazeH).toBeCloseTo(0.5, 2);

      // Sudden one-frame extreme jump
      const shifted = createMockLandmarks({ rIrisX: 0.39, lIrisX: 0.69 });
      const step2 = tracker.update(1033, shifted);

      // Value should move progressively towards the new value rather than jumping completely
      expect(step2.gazeH).toBeGreaterThan(0.5);
      expect(step2.gazeH).toBeLessThan(0.9);
    });

    it('identifies looking off-screen and flags distraction after 3 seconds', () => {
      let time = 1000;
      // Off-screen gaze (far left / right, e.g. h = 0.95)
      const offScreen = createMockLandmarks({ rIrisX: 0.40, lIrisX: 0.70 });

      // First second of looking away: off-screen but not yet distracted (< 3s)
      for (let i = 0; i < 30; i++) {
        tracker.update(time, offScreen);
        time += 33;
      }
      let status = tracker.update(time, offScreen);
      expect(status.isOnScreen).toBe(false);
      expect(status.isGazeDistracted).toBe(false);

      // Advance past 3.0 seconds continuous look-away
      time += 3500;
      status = tracker.update(time, offScreen);
      expect(status.isOnScreen).toBe(false);
      expect(status.isGazeDistracted).toBe(true);
    });
  });
});
