import { describe, it, expect } from 'vitest';
import parityFixture from '../fixtures/gamification_parity_fixture.json';
import { computeGamificationState } from '../index.js';

describe('Gamification Client-Server Parity Test', () => {
  it('computes exact session XP, caps, and streak matching the backend fixture', () => {
    const profile = {
      timezone: parityFixture.user.timezone,
      daily_goal_minutes: parityFixture.user.daily_goal_minutes,
      user_id: parityFixture.user.id,
    };

    const state = computeGamificationState(
      parityFixture.sessions,
      parityFixture.events,
      profile,
      parityFixture.today
    );

    const expectedSessionXp = parityFixture.expected.session_xp;
    const actualSessionRows = state.ledger_rows.filter((r) => r.source_type === 'SESSION');

    expect(actualSessionRows.length).toBe(expectedSessionXp.length);

    for (let i = 0; i < expectedSessionXp.length; i++) {
      const exp = expectedSessionXp[i];
      const act = actualSessionRows[i];

      expect(act.source_key).toBe(exp.session_id);
      expect(act.amount).toBe(exp.awarded_xp);
      expect(act.capped).toBe(exp.capped);
    }

    // Verify streak simulation
    expect(state.streak.current).toBe(parityFixture.expected.streak.current_streak);
    expect(state.streak.longest).toBe(parityFixture.expected.streak.longest_streak);
  });
});
