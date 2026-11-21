import { describe, it, expect } from 'vitest';
import {
  decodeTimelineSegments,
  extractTimelineMoments,
  computeHeatmap,
  computeDurationBuckets,
  computeSubjects,
  generateInsights,
} from '../index.js';
import { renderInsight } from '../../../i18n/insights.js';

describe('Analytics Library Unit Tests', () => {
  it('decodes timeline string into contiguous run-length segments', () => {
    const timeline = 'FFFFFRRRDDZ';
    const segments = decodeTimelineSegments(timeline, 110);

    expect(segments.length).toBe(4);
    expect(segments[0]).toEqual({ state: 'focused', start_offset: 0, seconds: 50 });
    expect(segments[1]).toEqual({ state: 'reading', start_offset: 50, seconds: 30 });
    expect(segments[2]).toEqual({ state: 'distracted', start_offset: 80, seconds: 20 });
    expect(segments[3]).toEqual({ state: 'drowsy', start_offset: 100, seconds: 10 });
  });

  it('extracts longest focus, longest distraction, and first drowsy moments', () => {
    const timeline = 'FFFFFFRRRRDDDDDDDDZZZZ';
    const segments = decodeTimelineSegments(timeline, 220);
    const events = [{ type: 'yawn', offset_seconds: 140 }];

    const moments = extractTimelineMoments(segments, events);

    expect(moments.longest_focus_run).toBeDefined();
    expect(moments.longest_focus_run.seconds).toBe(100); // 60s F + 40s R
    expect(moments.longest_distraction_run.seconds).toBe(80);
    expect(moments.first_drowsy_moment).toBeDefined();
    expect(moments.first_drowsy_moment.start_offset).toBe(140); // Yawn was earlier than Z segment
  });

  it('computes calendar heatmap levels 0..4 based on user quantiles', () => {
    const sessionTime = new Date();
    sessionTime.setHours(12, 0, 0, 0);
    const sessions = [
      {
        started_at: sessionTime.toISOString(),
        duration_seconds: 3600,
        timeline: 'F'.repeat(360),
      },
    ];

    const heatmap = computeHeatmap(sessions, 'Asia/Dhaka', 60);
    expect(heatmap.days.length).toBe(182);

    const activeDays = heatmap.days.filter((d) => d.study_seconds > 0);
    expect(activeDays.length).toBe(1);
    expect(activeDays[0].level).toBeGreaterThan(0);
    expect(activeDays[0].goal_hit).toBe(true);
  });

  it('enforces minimum-data threshold for insights', () => {
    const res = generateInsights({ sessions_count: 2, days_studied: 2 });
    expect(res.length).toBe(1);
    expect(res[0].code).toBe('NOT_ENOUGH_DATA');

    const renderedBn = renderInsight(res[0], 'bn');
    expect(renderedBn.title).toContain('ডাটা প্রয়োজন');

    const renderedEn = renderInsight(res[0], 'en');
    expect(renderedEn.title).toContain('More data needed');
  });

  it('triggers sweet spot length and long session fatigue insights', () => {
    const res = generateInsights({
      sessions_count: 8,
      days_studied: 5,
      weighted_focus_score: 72.0,
      duration_buckets: [
        { bucket: '15-30m', sessions_count: 4, avg_weighted_score: 88.0 },
        { bucket: '30-60m', sessions_count: 4, avg_weighted_score: 65.0 },
      ],
      session_fatigue: {
        short_score: 86.0,
        long_score: 62.0,
      },
    });

    const codes = res.map((i) => i.code);
    expect(codes).toContain('SWEET_SPOT_LENGTH');
    expect(codes).toContain('LONG_SESSION_FATIGUE');
  });
});
