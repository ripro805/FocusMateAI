import { describe, it, expect, beforeEach } from 'vitest';
import {
  computeMedian,
  validateCalibrationQuality,
  deriveCalibrationProfile,
  loadCalibrationProfile,
  saveCalibrationProfile,
  clearCalibrationProfile,
} from '../calibration.js';

describe('Calibration Suite (lib/calibration.js)', () => {
  describe('computeMedian', () => {
    it('returns 0 for empty array', () => {
      expect(computeMedian([])).toBe(0);
      expect(computeMedian(null)).toBe(0);
    });

    it('returns single element for length 1', () => {
      expect(computeMedian([0.25])).toBe(0.25);
    });

    it('calculates median for odd-length arrays', () => {
      expect(computeMedian([0.1, 0.5, 0.3])).toBe(0.3);
      expect(computeMedian([5, 1, 9, 3, 7])).toBe(5);
    });

    it('calculates median for even-length arrays as midpoint', () => {
      expect(computeMedian([0.1, 0.2, 0.3, 0.4])).toBe(0.25);
      expect(computeMedian([10, 20])).toBe(15);
    });

    it('is robust to extreme outliers', () => {
      const values = [0.32, 0.31, 0.33, 0.05, 0.32, 0.04, 0.32];
      expect(computeMedian(values)).toBe(0.32);
    });
  });

  describe('validateCalibrationQuality', () => {
    it('passes for valid neutral and closed samples', () => {
      const neutralSamples = Array(30).fill({ ear: 0.32, brightness: 120 });
      const closedSamples = Array(12).fill({ ear: 0.16, brightness: 120 });

      const result = validateCalibrationQuality({
        neutralSamples,
        closedSamples,
        missingNeutralCount: 2,
        missingClosedCount: 1,
      });

      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('rejects if neutral face was missing > 20% of the time', () => {
      const neutralSamples = Array(20).fill({ ear: 0.32, brightness: 120 });
      const closedSamples = Array(12).fill({ ear: 0.16, brightness: 120 });

      const result = validateCalibrationQuality({
        neutralSamples,
        closedSamples,
        missingNeutralCount: 10, // 10 / 30 = 33% > 20%
        missingClosedCount: 0,
      });

      expect(result.isValid).toBe(false);
      expect(result.error).toContain('Face was not detected consistently');
    });

    it('rejects if EAR difference between open and closed is less than 0.06', () => {
      const neutralSamples = Array(25).fill({ ear: 0.22, brightness: 120 });
      const closedSamples = Array(12).fill({ ear: 0.19, brightness: 120 }); // diff = 0.03 < 0.06

      const result = validateCalibrationQuality({
        neutralSamples,
        closedSamples,
        missingNeutralCount: 0,
        missingClosedCount: 0,
      });

      expect(result.isValid).toBe(false);
      expect(result.error).toContain('Eye contrast was too low');
    });

    it('rejects if ambient brightness is too low (< 40)', () => {
      const neutralSamples = Array(25).fill({ ear: 0.32, brightness: 25 });
      const closedSamples = Array(12).fill({ ear: 0.16, brightness: 25 });

      const result = validateCalibrationQuality({
        neutralSamples,
        closedSamples,
        missingNeutralCount: 0,
        missingClosedCount: 0,
      });

      expect(result.isValid).toBe(false);
      expect(result.error).toContain('Lighting is too dim');
    });
  });

  describe('deriveCalibrationProfile', () => {
    it('computes calibrated thresholds accurately and clamps them properly', () => {
      const neutralSamples = [
        { ear: 0.32, yaw: 4.0, pitch: -2.0, mar: 0.20, brightness: 110 },
        { ear: 0.30, yaw: 5.0, pitch: -3.0, mar: 0.22, brightness: 110 },
        { ear: 0.34, yaw: 3.0, pitch: -2.0, mar: 0.21, brightness: 110 },
      ];
      const closedSamples = [
        { ear: 0.16, yaw: 4.0, pitch: -2.0, brightness: 110 },
        { ear: 0.14, yaw: 4.5, pitch: -2.5, brightness: 110 },
      ];
      // Provide at least 10 screen samples for custom gaze bounds calculation
      const screenSamples = Array.from({ length: 12 }, (_, i) => ({
        gazeH: 0.25 + (i % 2) * 0.50, // alternates 0.25 and 0.75
        gazeV: 0.22 + (i % 2) * 0.56, // alternates 0.22 and 0.78
      }));

      const profile = deriveCalibrationProfile({
        neutralSamples,
        closedSamples,
        screenSamples,
      });

      expect(profile.isCalibrated).toBe(true);
      expect(profile.openEAR).toBe(0.32);
      expect(profile.closedEAR).toBe(0.15);

      // earThreshold = closedEAR + (openEAR - closedEAR) * 0.5 = 0.15 + 0.17 * 0.5 = 0.235
      expect(profile.earThreshold).toBeCloseTo(0.235, 2);

      // yawnThreshold = max(0.55, neutralMAR * 2.2) = max(0.55, 0.21 * 2.2 = 0.462) = 0.55
      expect(profile.yawnThreshold).toBe(0.55);

      // neutralYaw and neutralPitch medians
      expect(profile.neutralYaw).toBe(4.0);
      expect(profile.neutralPitch).toBe(-2.0);

      // gazeBounds min/max
      expect(profile.gazeBounds).toBeDefined();
      expect(profile.gazeBounds.minH).toBeLessThan(0.30);
      expect(profile.gazeBounds.maxH).toBeGreaterThan(0.70);
    });

    it('clamps earThreshold to sane bounds [0.12, 0.28]', () => {
      // Very wide eyes open: open=0.50, closed=0.20 -> mid = 0.35 -> clamped to 0.28
      const wideProfile = deriveCalibrationProfile({
        neutralSamples: [{ ear: 0.50, yaw: 0, pitch: 0, mar: 0.2, brightness: 100 }],
        closedSamples: [{ ear: 0.20, yaw: 0, pitch: 0, brightness: 100 }],
      });
      expect(wideProfile.earThreshold).toBe(0.28);

      // Very small eyes: open=0.18, closed=0.08 -> mid = 0.13
      const smallProfile = deriveCalibrationProfile({
        neutralSamples: [{ ear: 0.18, yaw: 0, pitch: 0, mar: 0.2, brightness: 100 }],
        closedSamples: [{ ear: 0.08, yaw: 0, pitch: 0, brightness: 100 }],
      });
      expect(smallProfile.earThreshold).toBeGreaterThanOrEqual(0.12);
    });
  });

  describe('Storage persistence', () => {
    beforeEach(() => {
      clearCalibrationProfile();
    });

    it('loads default profile when none is saved', () => {
      const p = loadCalibrationProfile();
      expect(p.isCalibrated).toBe(false);
      expect(p.earThreshold).toBe(0.20);
    });

    it('saves and reloads a calibrated profile', () => {
      const custom = {
        version: 1,
        isCalibrated: true,
        openEAR: 0.34,
        closedEAR: 0.16,
        earThreshold: 0.25,
        neutralYaw: 2.5,
        neutralPitch: -1.0,
        neutralMAR: 0.22,
        yawnThreshold: 0.58,
        gazeBounds: { minH: 0.2, maxH: 0.8, minV: 0.2, maxV: 0.8 },
        timestamp: 12345678,
      };

      saveCalibrationProfile(custom);
      const reloaded = loadCalibrationProfile();

      expect(reloaded.isCalibrated).toBe(true);
      expect(reloaded.earThreshold).toBe(0.25);
      expect(reloaded.openEAR).toBe(0.34);
    });
  });
});
