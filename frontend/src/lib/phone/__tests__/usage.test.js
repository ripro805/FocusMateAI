import { describe, it, expect, beforeEach } from 'vitest';
import { PhoneUsage } from '../usage.js';

describe('PhoneUsage', () => {
  let usage;
  let mockTime;

  beforeEach(() => {
    mockTime = 1000;
    usage = new PhoneUsage({ clock: () => mockTime, sensitivity: 'medium' });
  });

  it('starts in none state', () => {
    expect(usage.state).toBe('none');
    expect(usage.confidence).toBe(0);
  });

  it('transitions to visible_idle when track is visible but stationary on desk', () => {
    const track = {
      id: 1,
      visible: true,
      box: { x: 0.1, y: 0.8, w: 0.15, h: 0.15 }, // bottom desk area
      emaConf: 0.55,
    };
    const res = usage.update([track], { w: 640, h: 480 }, null, mockTime);

    expect(res.state).toBe('visible_idle');
    expect(res.confidence).toBe(0.55);
  });

  it('triggers in_use state after sustained in-use conditions (>= 4s)', () => {
    const track1 = {
      id: 1,
      visible: true,
      box: { x: 0.3, y: 0.4, w: 0.25, h: 0.35 },
      emaConf: 0.85,
    };
    const faceBox = { x: 0.4, y: 0.1, w: 0.2, h: 0.3 };

    // Initial frame sets history
    usage.update([track1], { w: 640, h: 480 }, faceBox, mockTime);

    // Simulate motion over 4.5 seconds
    for (let s = 1; s <= 5; s++) {
      mockTime += 1000;
      const trackMoving = {
        id: 1,
        visible: true,
        box: { x: 0.3 + (s % 2) * 0.05, y: 0.4, w: 0.25, h: 0.35 },
        emaConf: 0.85,
      };
      const res = usage.update([trackMoving], { w: 640, h: 480 }, faceBox, mockTime);
      if (s >= 4) {
        expect(res.state).toBe('in_use');
      }
    }
  });

  it('respects sensitivity presets', () => {
    const highUsage = new PhoneUsage({ sensitivity: 'high' });
    const lowUsage = new PhoneUsage({ sensitivity: 'low' });

    // Multipliers affect thresholds
    expect(highUsage._preset().confMult).toBeLessThan(lowUsage._preset().confMult);
  });

  it('suppresses false trigger when box overlaps face (face-overlap check)', () => {
    const faceBox = { x: 0.3, y: 0.2, w: 0.4, h: 0.5 };
    // Track that is right on top of face
    const faceOverlappingTrack = {
      id: 1,
      visible: true,
      box: { x: 0.32, y: 0.22, w: 0.35, h: 0.45 },
      emaConf: 0.9,
    };

    const triggers = usage._evalTriggers(faceOverlappingTrack, { w: 640, h: 480 }, faceBox, mockTime);
    expect(triggers.triggered).toBe(false);
  });
});
