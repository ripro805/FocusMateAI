import { describe, it, expect } from 'vitest';
import {
  calculateSessionBaseXP,
  checkOverlap,
  calculateLevel,
  xpForLevel,
  simulateStreak,
  generateDailyQuests,
  evaluateDailyQuests,
  computeGamificationState,
  diffState,
} from '../index.js';

describe('Gamification Pure Engine (Frontend)', () => {
  it('calculates session XP accurately with multiplier boundaries', () => {
    // Under 5 min -> 0 XP
    const shortS = { duration_seconds: 240, focused_seconds: 200, reading_seconds: 0 };
    expect(calculateSessionBaseXP(shortS).rawXp).toBe(0);

    // Score < 20% -> 0 XP
    const lowS = { duration_seconds: 1800, focused_seconds: 200, reading_seconds: 0 };
    expect(calculateSessionBaseXP(lowS).rawXp).toBe(0);

    // 30 min (1800s focused) at 95% -> base = 60, mult = 1.4 -> 84 XP
    const s95 = { duration_seconds: 1895, focused_seconds: 1800, reading_seconds: 0 };
    expect(calculateSessionBaseXP(s95).rawXp).toBe(84);

    // 30 min at 80% -> base = 60, mult = 1.25 -> 75 XP
    const s80 = { duration_seconds: 2250, focused_seconds: 1800, reading_seconds: 0 };
    expect(calculateSessionBaseXP(s80).rawXp).toBe(75);

    // 30 min at 70% -> base = 60, mult = 1.0 -> 60 XP
    const s70 = { duration_seconds: 2571, focused_seconds: 1800, reading_seconds: 0 };
    expect(calculateSessionBaseXP(s70).rawXp).toBe(60);

    // 150 min base cap (4 hours focused = 240 min -> capped at 150 min * 2 = 300 base XP * 1.4 = 420)
    const longS = { duration_seconds: 14400, focused_seconds: 14400, reading_seconds: 0 };
    expect(calculateSessionBaseXP(longS).rawXp).toBe(420);
  });

  it('detects session overlaps correctly (> 50% duration)', () => {
    const s1 = {
      started_at: '2026-05-10T10:00:00Z',
      ended_at: '2026-05-10T11:00:00Z',
      duration_seconds: 3600,
    };
    // Overlaps by 45 min (75% > 50%)
    const s2 = {
      started_at: '2026-05-10T10:15:00Z',
      ended_at: '2026-05-10T11:15:00Z',
      duration_seconds: 3600,
    };
    expect(checkOverlap(s2, [s1])).toBe(true);

    // Overlaps by only 10 min (16.7% <= 50%)
    const s3 = {
      started_at: '2026-05-10T10:50:00Z',
      ended_at: '2026-05-10T11:50:00Z',
      duration_seconds: 3600,
    };
    expect(checkOverlap(s3, [s1])).toBe(false);
  });

  it('computes levels and progress consistently with formula', () => {
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(2)).toBe(120);
    expect(xpForLevel(3)).toBe(364);

    const l2 = calculateLevel(200);
    expect(l2.level).toBe(2);
    expect(l2.xp_into_level).toBe(80);
    expect(l2.xp_for_next_level).toBe(244);
    expect(l2.progress).toBeCloseTo(80 / 244, 3);
  });

  it('simulates streaks, freezes, and at-risk condition', () => {
    const daysFoc = {};
    for (let i = 0; i < 7; i++) {
      daysFoc[`2026-05-${10 + i}`] = 1200;
    }
    const res7 = simulateStreak(daysFoc, '2026-05-10', '2026-05-16', 12);
    expect(res7.current_streak).toBe(7);
    expect(res7.freezes_available).toBe(1);

    // Miss day 17 -> consumes 1 freeze, streak preserved at 7
    daysFoc['2026-05-17'] = 0;
    const res8 = simulateStreak(daysFoc, '2026-05-10', '2026-05-18', 12);
    expect(res8.current_streak).toBe(7);
    expect(res8.freezes_available).toBe(0);
    expect(res8.frozen_days).toContain('2026-05-17');

    // Miss day 18 too -> no freeze left, resets to 0
    daysFoc['2026-05-18'] = 0;
    const res9 = simulateStreak(daysFoc, '2026-05-10', '2026-05-19', 12);
    expect(res9.current_streak).toBe(0);
  });

  it('generates deterministic daily quests from seed', () => {
    const q1 = generateDailyQuests(42, '2026-05-12');
    const q2 = generateDailyQuests(42, '2026-05-12');
    expect(q1).toEqual(q2);
    expect(q1.length).toBe(3);
  });

  it('diffs gamification states accurately for optimistic rewards', () => {
    const before = {
      level: 1,
      total_xp: 100,
      streak: { current: 1, freezes_available: 0 },
      ledger_rows: [{ source_key: 's1', source_type: 'SESSION', amount: 100 }],
      badges: [{ code: 'FIRST_LIGHT', earned: true }],
      today_quests: [{ code: 'FOCUS_MINUTES', completed: false }],
    };
    const after = {
      level: 2,
      total_xp: 220,
      streak: { current: 2, freezes_available: 0 },
      ledger_rows: [
        { source_key: 's1', source_type: 'SESSION', amount: 100 },
        { source_key: 's2', source_type: 'SESSION', amount: 80 },
        { source_key: 'quest:FOCUS_MINUTES:2026-05-12', source_type: 'QUEST', amount: 40 },
      ],
      badges: [
        { code: 'FIRST_LIGHT', earned: true },
        { code: 'STEADY_MIND', earned: true },
      ],
      today_quests: [{ code: 'FOCUS_MINUTES', completed: true }],
    };

    const diff = diffState(before, after);
    expect(diff.total_xp_awarded).toBe(120);
    expect(diff.level_before).toBe(1);
    expect(diff.level_after).toBe(2);
    expect(diff.leveled_up).toBe(true);
    expect(diff.new_badges).toEqual(['STEADY_MIND']);
    expect(diff.streak.after).toBe(2);
    expect(diff.quests_completed).toEqual(['FOCUS_MINUTES']);
  });
});
