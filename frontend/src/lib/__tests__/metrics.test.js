import { describe, it, expect } from 'vitest';
import {
  getEAR,
  getMAR,
  getHeadPose,
  getCompensatedEAR,
  getCompensatedThreshold,
} from '../metrics.js';
import {
  LEFT_EYE_INDICES,
  RIGHT_EYE_INDICES,
  MOUTH_INDICES,
} from '../constants.js';

describe('Metrics & Geometric Ratios (lib/metrics.js)', () => {
  describe('getMAR (Mouth Aspect Ratio)', () => {
    it('returns default 0.2 for missing or invalid landmarks', () => {
      expect(getMAR(null)).toBe(0.2);
      expect(getMAR([])).toBe(0.2);
    });

    it('calculates vertical inner lip distance divided by mouth width', () => {
      const landmarks = Array.from({ length: 468 }, () => ({ x: 0.5, y: 0.5, z: 0 }));

      // Mouth width between corners 78 and 308 = 0.20
      landmarks[MOUTH_INDICES.leftCorner] = { x: 0.40, y: 0.70, z: 0 };
      landmarks[MOUTH_INDICES.rightCorner] = { x: 0.60, y: 0.70, z: 0 };

      // Inner lips 13 and 14 vertical distance = 0.10
      landmarks[MOUTH_INDICES.innerUpper] = { x: 0.50, y: 0.65, z: 0 };
      landmarks[MOUTH_INDICES.innerLower] = { x: 0.50, y: 0.75, z: 0 };

      // MAR = 0.10 / 0.20 = 0.50
      expect(getMAR(landmarks)).toBeCloseTo(0.50, 2);
    });
  });

  describe('Reading Mode EAR Compensation', () => {
    it('does not alter raw EAR when looking straight or upwards (pitch <= 15 deg)', () => {
      expect(getCompensatedEAR(0.28, 0)).toBe(0.28);
      expect(getCompensatedEAR(0.28, 10)).toBe(0.28);
      expect(getCompensatedEAR(0.28, 15)).toBe(0.28);
      expect(getCompensatedEAR(0.28, -10)).toBe(0.28);
    });

    it('compensates for eyelid narrowing when looking down (pitch > 15 deg)', () => {
      // At 25 deg down: (25 - 15) * 0.010 = 0.10 -> factor = 1.10
      // 0.20 raw * 1.10 = 0.22 compensated
      const compensated = getCompensatedEAR(0.20, 25);
      expect(compensated).toBeGreaterThan(0.20);
      expect(compensated).toBeCloseTo(0.22, 2);
    });

    it('caps compensation factor at max 35%', () => {
      // At 60 deg down: capped at 1.35
      const compensated = getCompensatedEAR(0.20, 60);
      expect(compensated).toBeCloseTo(0.20 * 1.35, 2);
    });

    it('getCompensatedThreshold reduces required threshold when looking down', () => {
      const base = 0.20;
      // When straight, returns base threshold
      expect(getCompensatedThreshold(base, 0)).toBe(base);

      // When looking down 30 deg, reduces threshold slightly
      const reduced = getCompensatedThreshold(base, 30);
      expect(reduced).toBeLessThan(base);
      expect(reduced).toBeGreaterThanOrEqual(0.12);
    });
  });

  describe('getEAR (Eye Aspect Ratio)', () => {
    it('returns 0 for empty landmarks', () => {
      expect(getEAR([])).toBe(0);
      expect(getEAR(null)).toBe(0);
    });

    it('calculates open eye aspect ratio correctly', () => {
      const landmarks = Array.from({ length: 468 }, () => ({ x: 0.5, y: 0.5, z: 0 }));

      // Setup eye landmarks with realistic open eye spacing
      // Left eye: [362, 385, 387, 263, 373, 380]
      // Horizontal width = 0.10
      landmarks[362] = { x: 0.45, y: 0.40, z: 0 };
      landmarks[263] = { x: 0.55, y: 0.40, z: 0 };
      // Vertical top/bottom distances ~0.03
      landmarks[385] = { x: 0.48, y: 0.385, z: 0 };
      landmarks[380] = { x: 0.48, y: 0.415, z: 0 };
      landmarks[387] = { x: 0.52, y: 0.385, z: 0 };
      landmarks[373] = { x: 0.52, y: 0.415, z: 0 };

      // Mirror for right eye
      landmarks[33] = { x: 0.25, y: 0.40, z: 0 };
      landmarks[133] = { x: 0.35, y: 0.40, z: 0 };
      landmarks[160] = { x: 0.28, y: 0.385, z: 0 };
      landmarks[144] = { x: 0.28, y: 0.415, z: 0 };
      landmarks[158] = { x: 0.32, y: 0.385, z: 0 };
      landmarks[153] = { x: 0.32, y: 0.415, z: 0 };

      const ear = getEAR(landmarks);
      expect(ear).toBeGreaterThan(0.20);
      expect(ear).toBeLessThan(0.40);
    });
  });

  describe('getHeadPose', () => {
    it('derives yaw and pitch from identity transformation matrix', () => {
      // 4x4 row-major identity matrix
      const matrix = [
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1,
      ];
      const pose = getHeadPose(matrix);
      expect(pose.yaw).toBeCloseTo(0, 1);
      expect(pose.pitch).toBeCloseTo(0, 1);
    });

    it('falls back gracefully to landmark geometry if matrix is missing', () => {
      const landmarks = Array.from({ length: 468 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
      const pose = getHeadPose(null, landmarks);
      expect(typeof pose.yaw).toBe('number');
      expect(typeof pose.pitch).toBe('number');
    });
  });
});
