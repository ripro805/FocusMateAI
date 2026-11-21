import { describe, it, expect, beforeEach } from 'vitest';
import { NudgesManager } from '../src/background/nudges.js';

describe('Nudges Manager', () => {
  let nudges;

  beforeEach(() => {
    nudges = new NudgesManager({
      gentleMode: false,
      notificationsEnabled: true,
      interstitialEnabled: true,
      cooldownSeconds: 60,
    });
  });

  it('delivers badge when off-task for >= 10s', () => {
    expect(nudges.checkNudge({ category: 'offtask', currentOfftaskSeconds: 5 })).toBe('none');
    expect(nudges.checkNudge({ category: 'offtask', currentOfftaskSeconds: 15 })).toBe('badge');
  });

  it('delivers notification when off-task for >= 30s', () => {
    expect(nudges.checkNudge({ category: 'offtask', currentOfftaskSeconds: 35 })).toBe('notification');
  });

  it('delivers interstitial pause when off-task for >= 120s', () => {
    expect(nudges.checkNudge({ category: 'offtask', currentOfftaskSeconds: 125 })).toBe('interstitial');
  });

  it('disables interstitial in gentle mode', () => {
    nudges.gentleMode = true;
    expect(nudges.checkNudge({ category: 'offtask', currentOfftaskSeconds: 150 })).toBe('notification');
  });

  it('respects snooze', () => {
    nudges.snooze(5);
    expect(nudges.isSnoozed()).toBe(true);
    expect(nudges.checkNudge({ category: 'offtask', currentOfftaskSeconds: 200 })).toBe('none');
  });
});
