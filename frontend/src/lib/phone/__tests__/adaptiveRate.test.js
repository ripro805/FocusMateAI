import { describe, it, expect, beforeEach } from 'vitest';
import { AdaptiveRateController } from '../adaptiveRate.js';

describe('AdaptiveRateController', () => {
  let rate;
  let mockTime;

  beforeEach(() => {
    mockTime = 1000;
    rate = new AdaptiveRateController({ clock: () => mockTime, lowPowerMode: false });
  });

  it('runs at target cadence 3 Hz on desktop', () => {
    expect(rate.currentHz).toBe(3);
    // At 3 Hz, interval is ~333ms
    expect(rate.shouldInfer(mockTime)).toBe(true);
    // Too soon
    expect(rate.shouldInfer(mockTime + 100)).toBe(false);
    // After interval
    expect(rate.shouldInfer(mockTime + 334)).toBe(true);
  });

  it('steps down from 3 Hz to 2 Hz when inference p95 > 120ms', () => {
    // Feed 20 slow inferences (130ms each)
    for (let i = 0; i < 20; i++) {
      rate.recordInference(130);
    }
    expect(rate.p95Ms).toBeGreaterThan(120);
    expect(rate.currentHz).toBe(2);
  });

  it('steps down from 2 Hz to 1 Hz when inference p95 > 170ms', () => {
    for (let i = 0; i < 20; i++) {
      rate.recordInference(180);
    }
    expect(rate.p95Ms).toBeGreaterThan(170);
    expect(rate.currentHz).toBe(1);
  });

  it('steps up when p95 < 60ms', () => {
    // First step down to 2
    for (let i = 0; i < 20; i++) rate.recordInference(130);
    expect(rate.currentHz).toBe(2);

    // Feed fast inferences
    for (let i = 0; i < 20; i++) rate.recordInference(30);
    expect(rate.p95Ms).toBeLessThan(60);
    expect(rate.currentHz).toBe(3);
  });

  it('pauses when tab is hidden', () => {
    expect(rate.shouldInfer(mockTime)).toBe(true);
    rate.setTabHidden(true);
    expect(rate.shouldInfer(mockTime + 500)).toBe(false);
    rate.setTabHidden(false);
    expect(rate.shouldInfer(mockTime + 1000)).toBe(true);
  });
});
