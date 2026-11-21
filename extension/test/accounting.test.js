import { describe, it, expect, beforeEach } from 'vitest';
import { WebAccountingEngine } from '../src/background/accounting.js';

describe('Web Accounting Engine', () => {
  let engine;

  beforeEach(() => {
    engine = new WebAccountingEngine();
  });

  it('accumulates study seconds and tab switches', () => {
    engine.startSession('sess-1', 'wikipedia.org', 'study');

    const t0 = Date.now();
    engine.lastTickTime = t0;

    // Tick 2 seconds on study
    const r1 = engine.tick(t0 + 2000);
    expect(r1.category).toBe('study');
    expect(engine.seconds.study).toBe(2);
    expect(engine.seconds.tracking_active).toBe(2);

    // Switch to offtask
    engine.onTabSwitch('facebook.com', 'offtask');
    expect(engine.tabSwitches).toBe(1);
    expect(engine.offtaskEpisodes).toBe(1);

    // Tick 3 seconds on offtask
    engine.tick(t0 + 5000);
    expect(engine.seconds.offtask).toBe(3);
    expect(engine.seconds.tracking_active).toBe(5);
  });

  it('clamps gap jumps (e.g. laptop sleep) to max 5 seconds', () => {
    engine.startSession('sess-2', 'coursera.org', 'study');
    const t0 = Date.now();
    engine.lastTickTime = t0;

    // Simulate 3 hours elapsed during laptop sleep
    const r = engine.tick(t0 + 3 * 3600 * 1000);
    expect(r.deltaSeconds).toBe(5); // Clamped to 5s!
    expect(engine.seconds.study).toBe(5);
  });

  it('computes hidden distraction when app is reading or focused while browsing off-task', () => {
    engine.startSession('sess-3', 'facebook.com', 'offtask');
    engine.setAppState('reading'); // FocusMate camera sees reading posture

    const t0 = Date.now();
    engine.lastTickTime = t0;

    engine.tick(t0 + 4000);
    expect(engine.seconds.offtask).toBe(4);
    expect(engine.seconds.hidden_distraction).toBe(4); // Marked as hidden distraction!
  });

  it('accounts for outside browser time when window unfocused or idle', () => {
    engine.startSession('sess-4', 'khanacademy.org', 'study');
    engine.setWindowFocus(false); // Browser minimized

    const t0 = Date.now();
    engine.lastTickTime = t0;

    engine.tick(t0 + 3000);
    expect(engine.seconds.study).toBe(0);
    expect(engine.seconds.outside).toBe(3);
  });

  it('returns valid summary conforming to backend schema limits', () => {
    engine.startSession('sess-5', 'wikipedia.org', 'study');
    engine.tabSwitches = 6000; // artificially high
    engine.offtaskEpisodes = 800;

    const summary = engine.endSession();
    expect(summary.web_tab_switches).toBe(5000); // Capped at 5000
    expect(summary.web_offtask_episodes).toBe(500); // Capped at 500
    expect(summary.extension_version).toBe('1.0.0');
    expect(summary.web_tracking_active_seconds).toBe(0);
  });
});
