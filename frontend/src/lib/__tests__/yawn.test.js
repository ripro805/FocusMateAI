import { describe, it, expect, beforeEach } from 'vitest';
import { isYawnCondition, YawnDetector } from '../yawn.js';

describe('Yawn Detection Engine (lib/yawn.js)', () => {
  describe('isYawnCondition helper', () => {
    it('returns true when MAR exceeds or equals threshold and duration >= 1.5s', () => {
      // isYawnCondition(durationS, mar, threshold)
      expect(isYawnCondition(1.6, 0.60, 0.55)).toBe(true);
      expect(isYawnCondition(1.5, 0.55, 0.55)).toBe(true);
    });

    it('returns false when MAR is below threshold or duration < 1.5s', () => {
      expect(isYawnCondition(2.0, 0.40, 0.55)).toBe(false);
      expect(isYawnCondition(1.0, 0.65, 0.55)).toBe(false);
    });
  });

  describe('YawnDetector state machine & 1.5s duration filter', () => {
    let detector;

    beforeEach(() => {
      detector = new YawnDetector();
    });

    it('does not register a yawn for short mouth openings < 1.5s (e.g. talking, laughing)', () => {
      const threshold = 0.55;
      let time = 1000;

      // Mouth opens wide (MAR 0.65) for 1.0 second
      detector.update(time, 0.65, threshold);
      detector.update(time + 500, 0.65, threshold);
      detector.update(time + 1000, 0.65, threshold);

      // Mouth closes back to 0.20
      const result = detector.update(time + 1200, 0.20, threshold);

      expect(result.sessionYawnCount).toBe(0);
      expect(result.isYawning).toBe(false);
    });

    it('registers a completed yawn when mouth remains open >= 1.5s', () => {
      const threshold = 0.55;
      let time = 5000;

      // Start yawn
      let res = detector.update(time, 0.68, threshold);
      expect(res.isYawning).toBe(false); // < 1.5s

      // Mid-yawn (1.0s elapsed)
      res = detector.update(time + 1000, 0.70, threshold);
      expect(res.isYawning).toBe(false);

      // 1.5s reached -> isYawning turns true
      const midResult = detector.update(time + 1600, 0.69, threshold);
      expect(midResult.isYawning).toBe(true);
      expect(midResult.currentYawnDuration).toBeGreaterThanOrEqual(1.5);
      expect(midResult.sessionYawnCount).toBe(1);

      // Yawn finishes (mouth closes back to normal)
      const finalResult = detector.update(time + 2500, 0.22, threshold);
      expect(finalResult.isYawning).toBe(false);
      expect(finalResult.sessionYawnCount).toBe(1);
    });

    it('escalates fatigue when 3 or more yawns occur within 10 minutes', () => {
      const threshold = 0.55;
      let time = 10000;

      // Helper to simulate a full 2-second yawn
      const simulateYawn = (startTime) => {
        detector.update(startTime, 0.65, threshold);
        detector.update(startTime + 1600, 0.65, threshold);
        detector.update(startTime + 2200, 0.20, threshold);
      };

      // Yawn 1 at 0m
      simulateYawn(time);
      let res = detector.update(time + 3000, 0.20, threshold);
      expect(res.sessionYawnCount).toBe(1);
      expect(res.isYawnFatigue).toBe(false);

      // Yawn 2 at 3m
      time += 180000;
      simulateYawn(time);
      res = detector.update(time + 3000, 0.20, threshold);
      expect(res.sessionYawnCount).toBe(2);
      expect(res.isYawnFatigue).toBe(false);

      // Yawn 3 at 7m (3 yawns within 10m window)
      time += 240000;
      simulateYawn(time);
      res = detector.update(time + 3000, 0.20, threshold);
      expect(res.sessionYawnCount).toBe(3);
      expect(res.isYawnFatigue).toBe(true);
    });
  });
});
