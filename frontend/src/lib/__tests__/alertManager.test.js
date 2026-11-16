import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AlertManager } from '../alertManager.js';
import { ALERT_LEVELS, ATTENTION_STATES } from '../constants.js';

describe('Alert Manager State Machine (lib/alertManager.js)', () => {
  let currentTime = 10000;
  let mockSoundEngine;
  let manager;

  beforeEach(() => {
    currentTime = 10000;
    mockSoundEngine = {
      unlock: vi.fn(),
      playTone: vi.fn(),
      playWarningTone: vi.fn(),
      playUrgentAlarm: vi.fn(),
      playRecoveryChime: vi.fn(),
    };

    manager = new AlertManager({
      clock: () => currentTime,
      soundEngine: mockSoundEngine,
      cooldownMs: 20000,
      initialSilenceMs: 5000,
    });
    manager.startSession();
  });

  it('enforces initial 5-second silence period after session start', () => {
    // Current time is within 5s of session start (10000 + 3000 = 13000)
    currentTime = 13000;
    const result = manager.update(ATTENTION_STATES.DROWSY, ['Eyes closed']);

    expect(result.level).toBe(ALERT_LEVELS.NONE);
    expect(mockSoundEngine.playWarningTone).not.toHaveBeenCalled();
    expect(mockSoundEngine.playUrgentAlarm).not.toHaveBeenCalled();
  });

  it('escalates progressively: L1 at 0.5s, L2 at 2.5s, L3 at 5.0s for Drowsiness', () => {
    // Condition starts at 16000 (after 5s silence)
    currentTime = 16000;
    manager.update(ATTENTION_STATES.DROWSY, ['Eyes closed']);

    // 1. Condition at 0.6s -> Level 1 (glow/toast)
    currentTime = 16600;
    let alert = manager.update(ATTENTION_STATES.DROWSY, ['Eyes closed']);
    expect(alert.level).toBe(ALERT_LEVELS.LEVEL_1);
    expect(alert.condition).toBe(ATTENTION_STATES.DROWSY);

    // 2. Condition persists to 2.6s -> Level 2 (sound tone)
    currentTime = 18600;
    alert = manager.update(ATTENTION_STATES.DROWSY, ['Eyes closed 2.6s']);
    expect(alert.level).toBe(ALERT_LEVELS.LEVEL_2);
    expect(mockSoundEngine.playWarningTone).toHaveBeenCalled();

    // 3. Condition persists to 5.2s -> Level 3 (urgent alert)
    currentTime = 21200;
    alert = manager.update(ATTENTION_STATES.DROWSY, ['Eyes closed 5.2s']);
    expect(alert.level).toBe(ALERT_LEVELS.LEVEL_3);
    expect(mockSoundEngine.playUrgentAlarm).toHaveBeenCalled();
  });

  it('plays recovery chime and resets to Level NONE when student refocuses', () => {
    // Start condition at 16000
    currentTime = 16000;
    manager.update(ATTENTION_STATES.DROWSY);

    // Trigger Level 2 alert at 3.0s (19000)
    currentTime = 19000;
    manager.update(ATTENTION_STATES.DROWSY);
    expect(manager.currentAlertLevel).toBe(ALERT_LEVELS.LEVEL_2);

    // Student opens eyes and refocuses
    currentTime = 19500;
    const recovery = manager.update(ATTENTION_STATES.FOCUSED);

    expect(recovery.level).toBe(ALERT_LEVELS.NONE);
    expect(mockSoundEngine.playRecoveryChime).toHaveBeenCalled();
    expect(manager.activeCondition).toBeNull();
  });

  it('enforces 20-second cooldown between non-escalating alerts', () => {
    currentTime = 16000;
    manager.update(ATTENTION_STATES.DISTRACTED);

    // Trigger Level 1 at 0.7s (targetLevel = 1)
    currentTime = 16700;
    manager.update(ATTENTION_STATES.DISTRACTED);
    expect(manager.currentAlertLevel).toBe(ALERT_LEVELS.LEVEL_1);

    // Within cooldown window at 2.0s (still targetLevel = 1, < 3.5s for L2)
    currentTime = 18000;
    const sameLevel = manager.update(ATTENTION_STATES.DISTRACTED);
    expect(sameLevel.level).toBe(ALERT_LEVELS.LEVEL_1);
    expect(sameLevel.message).toBeDefined();
  });

  it('caps alerts and disables urgent alarm/voice when Gentle Mode is active', () => {
    manager.updateSettings({ gentleMode: true });
    currentTime = 16000;
    manager.update(ATTENTION_STATES.DROWSY);

    // Persist drowsiness for 10 seconds (would normally trigger Level 3)
    currentTime = 26000;
    const alert = manager.update(ATTENTION_STATES.DROWSY, ['Long closure']);

    // Should be capped at Level 2, no Level 3
    expect(alert.level).toBe(ALERT_LEVELS.LEVEL_2);
    expect(alert.isGentle).toBe(true);
    expect(mockSoundEngine.playUrgentAlarm).not.toHaveBeenCalled();
  });
});
