import { describe, it, expect } from 'vitest';
import fixtureData from '../fixtures/analytics_parity_fixture.json';
import {
  computeOverview,
  computeDaily,
  computeHourly,
  computeStateSplit,
  computeSubjects,
  computeDurationBuckets,
} from '../index.js';

describe('Frontend & Backend Parity Test', () => {
  const { timezone, sessions, expected } = fixtureData;

  it('computes identical weighted focus score and overview metrics', () => {
    const overview = computeOverview(sessions, 'all', null, timezone);
    const exp = expected.overview;

    expect(overview.total_seconds).toBe(exp.total_seconds);
    expect(overview.focused_seconds).toBe(exp.focused_seconds);
    expect(overview.weighted_focus_score).toBe(exp.weighted_focus_score);
    expect(overview.sessions_count).toBe(exp.sessions_count);
    expect(overview.total_yawns).toBe(exp.total_yawns);
    expect(overview.total_microsleeps).toBe(exp.total_microsleeps);
    expect(overview.days_studied).toBe(exp.days_studied);

    // Demonstrate why naive average is wrong and weighted focus score is correct
    const naiveAverage =
      sessions.reduce((acc, s) => acc + s.focus_score, 0) / sessions.length;
    expect(Number(naiveAverage.toFixed(1))).toBe(exp.naive_average_score);
    expect(overview.weighted_focus_score).not.toBe(Number(naiveAverage.toFixed(1)));
    expect(overview.weighted_focus_score).toBeLessThan(naiveAverage);
  });

  it('correctly splits session 5 across midnight boundaries in daily and hourly series', () => {
    const daily = computeDaily(sessions, 'all', null, timezone);
    const dailyMap = Object.fromEntries(daily.map((d) => [d.date, d]));

    // 2026-05-12 should have 1200 seconds (Session 4: 600s + Session 5 Day 1: 600s)
    expect(dailyMap['2026-05-12']).toBeDefined();
    expect(dailyMap['2026-05-12'].study_seconds).toBe(1200);

    // 2026-05-13 should have 2700 seconds (Session 5 Day 2: 1800s + Session 6: 900s)
    expect(dailyMap['2026-05-13']).toBeDefined();
    expect(dailyMap['2026-05-13'].study_seconds).toBe(2700);

    // Hourly distribution
    const { hourly } = computeHourly(sessions, 'all', null, timezone);
    const hoursMap = Object.fromEntries(hourly.map((h) => [h.hour, h]));

    // Hour 23 has 600s study
    expect(hoursMap[23].study_seconds).toBe(600);
    expect(hoursMap[23].focused_time).toBe(600);

    // Hour 0 has 1800s study, 600s focused
    expect(hoursMap[0].study_seconds).toBe(1800);
    expect(hoursMap[0].focused_time).toBe(600);
  });

  it('computes matching state split seconds', () => {
    const stateSplit = computeStateSplit(sessions, 'all', null, timezone);
    const expSplit = expected.state_split;

    expect(stateSplit.focused).toBe(expSplit.focused);
    expect(stateSplit.reading).toBe(expSplit.reading);
    expect(stateSplit.distracted).toBe(expSplit.distracted);
    expect(stateSplit.drowsy).toBe(expSplit.drowsy);
    expect(stateSplit.away).toBe(expSplit.away);
  });
});
