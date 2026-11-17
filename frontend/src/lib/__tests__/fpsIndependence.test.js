import { describe, it, expect } from 'vitest';
import { AttentionEngine } from '../attentionEngine.js';
import { ATTENTION_STATES } from '../constants.js';

describe('FocusMate AI - Engine FPS Independence (10 FPS Desk Stand vs 30 FPS)', () => {
  it('triggers DROWSY at the same elapsed time (1.0s microsleep / 1.5s closure) whether at 10 FPS or 30 FPS', () => {
    // 1. Run at 10 FPS (Desk Stand Low-Power Mode: dt = 100ms)
    const engine10 = new AttentionEngine();
    let time10 = 1000;
    let stateAt0_6s_10 = null;
    let stateAt1_2s_10 = null;

    // First frame (neutral/awake)
    engine10.update({ ear: 0.30, yaw: 0, pitch: 0, mar: 0.15, faceFound: true }, time10);

    // Eyes closed (EAR = 0.10) for 2.0 seconds in steps of 100ms
    for (let step = 1; step <= 20; step++) {
      time10 += 100;
      const res = engine10.update({ ear: 0.10, yaw: 0, pitch: 0, mar: 0.15, faceFound: true }, time10);
      if (step === 6) stateAt0_6s_10 = res.state; // 0.6s
      if (step === 12) stateAt1_2s_10 = res.state; // 1.2s
    }

    // At 0.6s: Natural blink duration, not drowsy
    expect(stateAt0_6s_10).not.toBe(ATTENTION_STATES.DROWSY);
    // At 1.2s: Crossed 1.0s threshold, drowsy
    expect(stateAt1_2s_10).toBe(ATTENTION_STATES.DROWSY);

    // 2. Run at 30 FPS (Standard Mode: dt = 33.3ms)
    const engine30 = new AttentionEngine();
    let time30 = 1000;
    let stateAt0_6s_30 = null;
    let stateAt1_2s_30 = null;

    engine30.update({ ear: 0.30, yaw: 0, pitch: 0, mar: 0.15, faceFound: true }, time30);

    for (let step = 1; step <= 60; step++) {
      time30 += 33.333;
      const res = engine30.update({ ear: 0.10, yaw: 0, pitch: 0, mar: 0.15, faceFound: true }, time30);
      const elapsed = time30 - 1000;
      if (elapsed >= 550 && elapsed <= 650 && !stateAt0_6s_30) stateAt0_6s_30 = res.state;
      if (elapsed >= 1150 && elapsed <= 1250 && !stateAt1_2s_30) stateAt1_2s_30 = res.state;
    }

    expect(stateAt0_6s_30).not.toBe(ATTENTION_STATES.DROWSY);
    expect(stateAt1_2s_30).toBe(ATTENTION_STATES.DROWSY);
  });
});
