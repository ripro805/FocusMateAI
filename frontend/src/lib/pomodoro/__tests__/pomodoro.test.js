import { describe, it, expect } from 'vitest';
import { PomodoroEngine, POMODORO_PHASES } from '../engine.js';

describe('Pomodoro Engine (Timestamp-Based State Machine)', () => {
  it('manages phase order and triggers long break after configured blocks', () => {
    let mockTime = 1000000;
    const nowFn = () => mockTime;

    const engine = new PomodoroEngine({
      nowFn,
      preset: 'classic', // 25 focus, 5 short break, 15 long break, 4 blocks before long break
    });

    expect(engine.phase).toBe(POMODORO_PHASES.IDLE);

    // 1. Start Run -> Focus Block 1
    engine.startRun('run-123');
    expect(engine.phase).toBe(POMODORO_PHASES.FOCUS);
    expect(engine.getRemainingSeconds()).toBe(25 * 60);

    // Advance 25 minutes
    mockTime += 25 * 60 * 1000;
    expect(engine.getRemainingSeconds()).toBe(0);
    expect(engine.isPhaseExpired()).toBe(true);

    // Complete Block 1 -> Short Break
    engine.completeBlock();
    expect(engine.phase).toBe(POMODORO_PHASES.SHORT_BREAK);
    expect(engine.completedBlocksCount).toBe(1);
    expect(engine.getRemainingSeconds()).toBe(5 * 60);

    // Next Phase -> Focus Block 2
    mockTime += 5 * 60 * 1000;
    engine.nextPhase();
    expect(engine.phase).toBe(POMODORO_PHASES.FOCUS);
    expect(engine.blockIndex).toBe(2);

    // Complete Blocks 2, 3, 4
    engine.completeBlock(); // Break 2
    engine.nextPhase();     // Block 3
    engine.completeBlock(); // Break 3
    engine.nextPhase();     // Block 4
    expect(engine.completedBlocksCount).toBe(3);

    // Complete 4th block -> Should trigger LONG_BREAK (after 4 blocks)
    engine.completeBlock();
    expect(engine.completedBlocksCount).toBe(4);
    expect(engine.phase).toBe(POMODORO_PHASES.LONG_BREAK);
    expect(engine.getRemainingSeconds()).toBe(15 * 60);
  });

  it('handles early ending of focus blocks', () => {
    let mockTime = 1000000;
    const nowFn = () => mockTime;
    const engine = new PomodoroEngine({ nowFn, preset: 'classic' });

    engine.startRun();
    mockTime += 10 * 60 * 1000; // 10 minutes in
    expect(engine.getRemainingSeconds()).toBe(15 * 60);

    engine.endEarly();
    expect(engine.phase).toBe(POMODORO_PHASES.SHORT_BREAK);
    expect(engine.completedBlocksCount).toBe(1);
  });

  it('allows extending breaks up to 2 times (+2 min each)', () => {
    let mockTime = 1000000;
    const nowFn = () => mockTime;
    const engine = new PomodoroEngine({ nowFn, preset: 'classic' });

    engine.startRun();
    engine.completeBlock(); // Short break (5 min = 300s)
    expect(engine.getRemainingSeconds()).toBe(300);

    // 1st Extension: +2 min (120s) -> 420s
    const ext1 = engine.extendBreak(2);
    expect(ext1).toBe(true);
    expect(engine.getRemainingSeconds()).toBe(420);

    // 2nd Extension: +2 min (120s) -> 540s
    const ext2 = engine.extendBreak(2);
    expect(ext2).toBe(true);
    expect(engine.getRemainingSeconds()).toBe(540);

    // 3rd Extension -> Rejected (max 2 extensions)
    const ext3 = engine.extendBreak(2);
    expect(ext3).toBe(false);
    expect(engine.getRemainingSeconds()).toBe(540);
  });

  it('restores state after page refresh or background tab elapsed time', () => {
    let mockTime = 5000000;
    const nowFn = () => mockTime;
    const engine = new PomodoroEngine({ nowFn, preset: 'classic' });

    engine.startRun('persist-test');
    mockTime += 5 * 60 * 1000;

    const saved = engine.serialize();

    // Create fresh instance and restore
    const restoredEngine = new PomodoroEngine({ nowFn });
    restoredEngine.restore(saved);

    expect(restoredEngine.runId).toBe('persist-test');
    expect(restoredEngine.phase).toBe(POMODORO_PHASES.FOCUS);
    expect(restoredEngine.getRemainingSeconds()).toBe(20 * 60);
  });
});
