import { describe, it, expect, beforeEach } from 'vitest';
import { calculatePERCLOS, PERCLOSMonitor } from '../perclos.js';

describe('PERCLOS Engine (lib/perclos.js)', () => {
  describe('calculatePERCLOS pure function', () => {
    it('returns 0 for empty or zero-duration inputs', () => {
      expect(calculatePERCLOS([]).perclos).toBe(0);
      expect(calculatePERCLOS(null).perclos).toBe(0);
      expect(calculatePERCLOS([{ timestamp: 1000, isClosed: false }]).perclos).toBe(0);
    });

    it('calculates exact percentage of eye closure', () => {
      // 60-second window with samples every 1000ms
      // 12 seconds closed out of 60 seconds = 20%
      const samples = [];
      for (let t = 0; t <= 60000; t += 1000) {
        samples.push({ timestamp: t, isClosed: t < 12000 });
      }
      const result = calculatePERCLOS(samples, 60000, 60000);
      expect(result.perclos).toBe(20);
      expect(result.level).toBe('tired'); // 15-30%
    });

    it('clamps output between 0 and 100', () => {
      const allOpen = [];
      for (let t = 0; t <= 60000; t += 1000) {
        allOpen.push({ timestamp: t, isClosed: false });
      }
      expect(calculatePERCLOS(allOpen, 60000, 60000).perclos).toBe(0);

      const allClosed = [];
      for (let t = 0; t <= 60000; t += 1000) {
        allClosed.push({ timestamp: t, isClosed: true });
      }
      expect(calculatePERCLOS(allClosed, 60000, 60000).perclos).toBe(100);
    });
  });

  describe('PERCLOSMonitor sliding window & level categorizations', () => {
    let monitor;

    beforeEach(() => {
      monitor = new PERCLOSMonitor();
    });

    it('starts with 0% PERCLOS and alert level', () => {
      const stats = monitor.getMetrics(1000);
      expect(stats.perclos).toBe(0);
      expect(stats.perclosLevel).toBe('alert');
      expect(stats.isMicrosleep).toBe(false);
    });

    it('categorizes levels according to thresholds: <15% alert, 15-30% tired, >30% drowsy_risk', () => {
      const threshold = 0.20;
      let time = 1000;

      // 1. Alert test: feed 60 samples with small closure
      for (let i = 0; i < 60; i++) {
        const ear = i < 5 ? 0.15 : 0.30;
        monitor.addSample(time, ear, threshold);
        time += 1000;
      }
      let stats = monitor.getMetrics(time);
      expect(stats.perclosLevel).toBe('alert');
      expect(stats.perclos).toBeLessThan(15);

      // 2. Tired test: reset and feed 60s with 12s closed (20% -> 15-30%)
      monitor.reset();
      time = 1000;
      for (let i = 0; i < 60; i++) {
        const ear = i < 12 ? 0.15 : 0.30;
        monitor.addSample(time, ear, threshold);
        time += 1000;
      }
      stats = monitor.getMetrics(time);
      expect(stats.perclosLevel).toBe('tired');
      expect(stats.perclos).toBeGreaterThanOrEqual(15);
      expect(stats.perclos).toBeLessThanOrEqual(30);

      // 3. Drowsy Risk test: reset and feed 60s with 24s closed (40% > 30%)
      monitor.reset();
      time = 1000;
      for (let i = 0; i < 60; i++) {
        const ear = i < 24 ? 0.15 : 0.30;
        monitor.addSample(time, ear, threshold);
        time += 1000;
      }
      stats = monitor.getMetrics(time);
      expect(stats.perclosLevel).toBe('drowsy_risk');
      expect(stats.perclos).toBeGreaterThan(30);
    });

    it('detects microsleep when continuous closure exceeds 1.0 second', () => {
      const threshold = 0.20;
      let time = 5000;

      // 0.8s closed -> not yet microsleep
      monitor.addSample(time, 0.12, threshold);
      monitor.addSample(time + 800, 0.12, threshold);
      expect(monitor.getMetrics(time + 800).isMicrosleep).toBe(false);

      // 1.2s closed -> triggers microsleep
      monitor.addSample(time + 1200, 0.12, threshold);
      const stats = monitor.getMetrics(time + 1200);
      expect(stats.isMicrosleep).toBe(true);
      expect(stats.currentClosureDuration).toBeGreaterThanOrEqual(1.0);

      // Eyes open -> microsleep clears
      monitor.addSample(time + 1400, 0.30, threshold);
      expect(monitor.getMetrics(time + 1400).isMicrosleep).toBe(false);
    });

    it('tracks blink rate per minute and average blink duration', () => {
      let time = 10000;

      // Record 18 natural blinks over 60 seconds
      for (let i = 0; i < 18; i++) {
        monitor.recordBlink(time + i * 3000, 0.22); // 220ms blink duration
      }

      const stats = monitor.getMetrics(time + 60000);
      expect(stats.blinkRatePerMin).toBe(18);
      expect(stats.avgBlinkDurationS).toBeCloseTo(0.22, 2);
    });
  });
});
