import { describe, it, expect, beforeEach } from 'vitest';
import { AttentionEngine } from '../attentionEngine.js';
import { ATTENTION_STATES } from '../constants.js';

describe('AttentionEngine Master Decision Engine (lib/attentionEngine.js)', () => {
  let engine;

  beforeEach(() => {
    engine = new AttentionEngine();
    engine.configure({
      sensitivity: 'medium',
      calibration: null,
      gentleMode: false,
    });
  });

  it('initializes with IDLE state and 100 focus score', () => {
    expect(engine.currentState).toBe(ATTENTION_STATES.IDLE);
    expect(engine.focusScore).toBe(100);
  });

  it('maintains Focused state when eyes are open and looking forward', () => {
    let time = 1000;
    let res;

    for (let i = 0; i < 30; i++) {
      res = engine.update({
        ear: 0.32,
        yaw: 2.0,
        pitch: -1.0,
        mar: 0.18,
        faceFound: true,
      }, time);
      time += 100;
    }

    expect(res.state).toBe(ATTENTION_STATES.FOCUSED);
    expect(res.focusScore).toBe(100);
  });

  it('transitions to Distracted when head is turned > 25 degrees for >= 3 seconds', () => {
    let time = 1000;

    // Head turned right 30 degrees (exceeds 25 deg limit)
    // 0 - 2.5s: still Focused (duration filter < 3.0s)
    for (let i = 0; i < 25; i++) {
      engine.update({
        ear: 0.30,
        yaw: 30.0,
        pitch: 0.0,
        mar: 0.18,
        faceFound: true,
      }, time);
      time += 100;
    }
    expect(engine.currentState).toBe(ATTENTION_STATES.FOCUSED);

    // Reach 3.2s
    for (let i = 0; i < 7; i++) {
      engine.update({
        ear: 0.30,
        yaw: 30.0,
        pitch: 0.0,
        mar: 0.18,
        faceFound: true,
      }, time);
      time += 100;
    }

    expect(engine.currentState).toBe(ATTENTION_STATES.DISTRACTED);
  });

  it('enforces strict Priority Ladder: Drowsy > Distracted', () => {
    let time = 1000;

    // First make state Distracted (head turned)
    for (let i = 0; i < 35; i++) {
      engine.update({
        ear: 0.30,
        yaw: 32.0,
        pitch: 0.0,
        mar: 0.18,
        faceFound: true,
      }, time);
      time += 100;
    }
    expect(engine.currentState).toBe(ATTENTION_STATES.DISTRACTED);

    // Now eyes close as well for 1.6s (> 1.5s drowsy threshold) while head is still turned
    for (let i = 0; i < 16; i++) {
      engine.update({
        ear: 0.14,
        yaw: 32.0,
        pitch: 0.0,
        mar: 0.18,
        faceFound: true,
      }, time);
      time += 100;
    }

    // Drowsiness MUST override Distraction
    expect(engine.currentState).toBe(ATTENTION_STATES.DROWSY);
  });

  it('activates Reading Mode when head pitches downward 15-45 deg for >= 3s', () => {
    let time = 1000;
    let res;

    // Pitch down 25 degrees (looking down at notebook/reading)
    for (let i = 0; i < 35; i++) {
      res = engine.update({
        ear: 0.22,
        yaw: 0.0,
        pitch: 25.0, // downward pitch
        mar: 0.18,
        faceFound: true,
      }, time);
      time += 100;
    }

    expect(res.isReadingMode).toBe(true);
  });

  it('triggers immediate Drowsy on sudden downward head drop (nodding off)', () => {
    let time = 1000;

    // Student sitting steady with eyes already closing (3 frames of 0.12)
    for (let i = 0; i < 5; i++) {
      engine.update({
        ear: 0.12,
        yaw: 0,
        pitch: 0,
        mar: 0.18,
        faceFound: true,
      }, time);
      time += 100;
    }

    // Sudden rapid downward head drop in 100ms
    // pitch moves from 0 to 40 in 100ms -> velocity = 400 deg/s (>> 35 deg/s)
    const result = engine.update({
      ear: 0.12,
      yaw: 0,
      pitch: 40.0,
      mar: 0.18,
      faceFound: true,
    }, time + 100);

    expect(result.state).toBe(ATTENTION_STATES.DROWSY);
    expect(result.reasons.some((r) => r.toLowerCase().includes('nodding'))).toBe(true);
  });

  it('marks Distracted when phone is in_use or visible while looking down even if facing camera', () => {
    let time = 1000;
    const res1 = engine.update({
      ear: 0.30,
      yaw: 0,
      pitch: 0,
      mar: 0.18,
      faceFound: true,
      phone: { state: 'in_use', isAllowed: false },
    }, time);
    expect(res1.state).toBe(ATTENTION_STATES.DISTRACTED);

    let res2;
    for (let i = 0; i < 5; i++) {
      time += 100;
      res2 = engine.update({
        ear: 0.30,
        yaw: 0,
        pitch: 16,
        mar: 0.18,
        faceFound: true,
        phone: { state: 'visible_idle', isAllowed: false },
      }, time);
    }
    expect(res2.state).toBe(ATTENTION_STATES.DISTRACTED);
  });

  it('does NOT enter auto Reading Mode when looking down at an empty desk (bookDetected=false)', () => {
    let time = 1000;
    let res;
    for (let i = 0; i < 40; i++) {
      res = engine.update({
        ear: 0.25,
        yaw: 0,
        pitch: 28.0, // > 25 deg pitchLimit, looking down at empty table
        mar: 0.18,
        faceFound: true,
        bookDetected: false,
      }, time);
      time += 100;
    }

    expect(res.isReadingMode).toBe(false);
    expect(res.state).toBe(ATTENTION_STATES.DISTRACTED);
  });
});
