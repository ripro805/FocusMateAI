import { describe, it, expect } from 'vitest';
import {
  analyzeSessionFatigueOnset,
  suggestAdaptivePomodoro,
  getBreakNudgeMinute,
} from '../predictors.js';

describe('FocusMate AI - Predictors & Adaptive Pomodoro', () => {
  it('detects fatigue onset when focus rate drops by >= 15 points on synthetic timeline', () => {
    // 180 buckets = 30 min of high focus 'F'
    const highFocusPart = 'F'.repeat(180);
    // 90 buckets = 15 min of distraction/drowsiness 'D', 'Z'
    const fatiguePart = 'DZAZDDZZADZZDDZADZ'.repeat(5); // 90 buckets
    const timeline = highFocusPart + fatiguePart; // 270 buckets = 45 min

    const onsetMinute = analyzeSessionFatigueOnset(timeline);
    expect(onsetMinute).not.toBeNull();
    // Drop occurred around minute 30-35
    expect(onsetMinute).toBeGreaterThanOrEqual(30.0);
    expect(onsetMinute).toBeLessThanOrEqual(45.0);
  });

  it('returns null for short sessions (< 30 minutes)', () => {
    const shortTimeline = 'F'.repeat(100); // ~16.6 minutes
    expect(analyzeSessionFatigueOnset(shortTimeline)).toBeNull();
  });

  it('suggests adaptive Pomodoro block clamped between 15 and 50 minutes', () => {
    // Fatigue onset at 28 mins -> target 25m -> rounds to 25m
    expect(suggestAdaptivePomodoro(28)).toBe(25);

    // Fatigue onset at 42 mins -> target 39m -> rounds to 40m
    expect(suggestAdaptivePomodoro(42)).toBe(40);

    // Fatigue onset at 14 mins -> clamps to min 15m
    expect(suggestAdaptivePomodoro(14)).toBe(15);

    // Fatigue onset at 65 mins -> clamps to max 50m
    expect(suggestAdaptivePomodoro(65)).toBe(50);

    // Default when no onset is detected
    expect(suggestAdaptivePomodoro(null)).toBe(25);
  });

  it('calculates break nudge minute 3 minutes before fatigue onset', () => {
    expect(getBreakNudgeMinute(25)).toBe(22);
    expect(getBreakNudgeMinute(35)).toBe(32);
    // Clamping limits
    expect(getBreakNudgeMinute(10)).toBe(12);
    expect(getBreakNudgeMinute(60)).toBe(47);
  });
});
