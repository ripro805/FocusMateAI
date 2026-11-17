/**
 * FocusMate AI - Pure Timestamp-Based Pomodoro Engine
 * State machine managing phases, run IDs, break extensions, and background tab recovery.
 * Uses injected clock for deterministic unit testing. Never counts ticks.
 */

import { POMODORO_PRESETS } from './presets.js';

export const POMODORO_PHASES = {
  IDLE: 'idle',
  FOCUS: 'focus',
  SHORT_BREAK: 'short_break',
  LONG_BREAK: 'long_break',
};

export class PomodoroEngine {
  constructor({ nowFn = () => Date.now(), preset = 'classic', customConfig = null } = {}) {
    this.nowFn = nowFn;
    this.presetKey = preset;
    this.customConfig = customConfig;

    this.phase = POMODORO_PHASES.IDLE;
    this.runId = null;
    this.blockIndex = 1;
    this.completedBlocksCount = 0;
    this.breaksTakenCount = 0;

    this.phaseStartAt = null;
    this.phaseEndAt = null;
    this.plannedSeconds = 0;
    this.breakExtensionsCount = 0;
  }

  getConfig() {
    if (this.presetKey === 'custom' && this.customConfig) {
      return { ...POMODORO_PRESETS.custom, ...this.customConfig };
    }
    return POMODORO_PRESETS[this.presetKey] || POMODORO_PRESETS.classic;
  }

  startRun(runId = null) {
    this.runId = runId || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `run-${this.nowFn()}`);
    this.blockIndex = 1;
    this.completedBlocksCount = 0;
    this.breaksTakenCount = 0;
    this.startFocus();
  }

  startFocus() {
    const config = this.getConfig();
    const now = this.nowFn();
    this.phase = POMODORO_PHASES.FOCUS;
    this.plannedSeconds = config.focusMinutes * 60;
    this.phaseStartAt = now;
    this.phaseEndAt = now + this.plannedSeconds * 1000;
    this.breakExtensionsCount = 0;
  }

  completeBlock() {
    this.completedBlocksCount += 1;
    this.nextBreak();
  }

  endEarly() {
    if (this.phase !== POMODORO_PHASES.FOCUS) return;
    this.completeBlock();
  }

  nextBreak() {
    const config = this.getConfig();
    const isLong = this.completedBlocksCount % config.blocksBeforeLongBreak === 0;

    this.phase = isLong ? POMODORO_PHASES.LONG_BREAK : POMODORO_PHASES.SHORT_BREAK;
    const breakMinutes = isLong ? config.longBreakMinutes : config.shortBreakMinutes;
    this.plannedSeconds = breakMinutes * 60;

    const now = this.nowFn();
    this.phaseStartAt = now;
    this.phaseEndAt = now + this.plannedSeconds * 1000;
    this.breakExtensionsCount = 0;
    this.breaksTakenCount += 1;
  }

  skipBreak() {
    if (this.phase !== POMODORO_PHASES.SHORT_BREAK && this.phase !== POMODORO_PHASES.LONG_BREAK) return;
    this.blockIndex += 1;
    this.startFocus();
  }

  extendBreak(extraMinutes = 2) {
    if (this.phase !== POMODORO_PHASES.SHORT_BREAK && this.phase !== POMODORO_PHASES.LONG_BREAK) return false;
    if (this.breakExtensionsCount >= 2) return false;

    this.breakExtensionsCount += 1;
    const extraMs = extraMinutes * 60 * 1000;
    this.phaseEndAt += extraMs;
    this.plannedSeconds += extraMinutes * 60;
    return true;
  }

  nextPhase() {
    if (this.phase === POMODORO_PHASES.FOCUS) {
      this.completeBlock();
    } else if (this.phase === POMODORO_PHASES.SHORT_BREAK || this.phase === POMODORO_PHASES.LONG_BREAK) {
      this.blockIndex += 1;
      this.startFocus();
    }
  }

  stopRun() {
    this.phase = POMODORO_PHASES.IDLE;
    this.phaseStartAt = null;
    this.phaseEndAt = null;
    this.plannedSeconds = 0;
    this.breakExtensionsCount = 0;
  }

  getRemainingSeconds() {
    if (this.phase === POMODORO_PHASES.IDLE || !this.phaseEndAt) return 0;
    const now = this.nowFn();
    return Math.max(0, Math.ceil((this.phaseEndAt - now) / 1000));
  }

  getElapsedSeconds() {
    if (this.phase === POMODORO_PHASES.IDLE || !this.phaseStartAt) return 0;
    const now = this.nowFn();
    const end = Math.min(now, this.phaseEndAt || now);
    return Math.max(0, Math.floor((end - this.phaseStartAt) / 1000));
  }

  getProgress() {
    if (this.phase === POMODORO_PHASES.IDLE || !this.plannedSeconds) return 0.0;
    const remaining = this.getRemainingSeconds();
    return Math.min(1.0, Math.max(0.0, 1.0 - remaining / this.plannedSeconds));
  }

  isPhaseExpired() {
    if (this.phase === POMODORO_PHASES.IDLE || !this.phaseEndAt) return false;
    return this.nowFn() >= this.phaseEndAt;
  }

  serialize() {
    return JSON.stringify({
      presetKey: this.presetKey,
      customConfig: this.customConfig,
      phase: this.phase,
      runId: this.runId,
      blockIndex: this.blockIndex,
      completedBlocksCount: this.completedBlocksCount,
      breaksTakenCount: this.breaksTakenCount,
      phaseStartAt: this.phaseStartAt,
      phaseEndAt: this.phaseEndAt,
      plannedSeconds: this.plannedSeconds,
      breakExtensionsCount: this.breakExtensionsCount,
    });
  }

  restore(jsonStr) {
    if (!jsonStr) return;
    try {
      const data = JSON.parse(jsonStr);
      this.presetKey = data.presetKey || 'classic';
      this.customConfig = data.customConfig || null;
      this.phase = data.phase || POMODORO_PHASES.IDLE;
      this.runId = data.runId || null;
      this.blockIndex = data.blockIndex || 1;
      this.completedBlocksCount = data.completedBlocksCount || 0;
      this.breaksTakenCount = data.breaksTakenCount || 0;
      this.phaseStartAt = data.phaseStartAt || null;
      this.phaseEndAt = data.phaseEndAt || null;
      this.plannedSeconds = data.plannedSeconds || 0;
      this.breakExtensionsCount = data.breakExtensionsCount || 0;
    } catch (err) {
      console.warn('[PomodoroEngine] Restore failed:', err);
    }
  }
}
