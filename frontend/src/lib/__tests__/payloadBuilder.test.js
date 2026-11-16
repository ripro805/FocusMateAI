import { describe, it, expect } from 'vitest';
import { buildSessionPayload, generateUUID, detectDeviceType } from '../payloadBuilder.js';

describe('payloadBuilder', () => {
  it('generates a valid UUID string', () => {
    const id = generateUUID();
    expect(typeof id).toBe('string');
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
  });

  it('detects a device type', () => {
    const dev = detectDeviceType();
    expect(['desktop', 'mobile', 'tablet']).toContain(dev);
  });

  it('balances state seconds to match durationSeconds exactly', () => {
    const start = new Date('2026-01-01T10:00:00Z').getTime();
    const end = new Date('2026-01-01T10:01:00Z').getTime(); // 60 seconds

    const mockData = {
      startTime: start,
      endTime: end,
      durationSeconds: 60,
      focusedSeconds: 30,
      readingSeconds: 15,
      distractedSeconds: 10,
      drowsySeconds: 2,
      awaySeconds: 1, // sum = 58, 2 seconds short
      timeline: 'FFFFFF',
      events: [],
    };

    const payload = buildSessionPayload(mockData, { sensitivity: 'high' });

    expect(payload.duration_seconds).toBe(60);
    const sum =
      payload.focused_seconds +
      payload.reading_seconds +
      payload.distracted_seconds +
      payload.drowsy_seconds +
      payload.away_seconds;
    expect(sum).toBe(60);
    expect(payload.focused_seconds).toBe(32); // absorbed the +2 difference
    expect(payload.sensitivity).toBe('high');
  });

  it('ensures timeline length matches ceil(duration_seconds / 10)', () => {
    const start = new Date('2026-01-01T10:00:00Z').getTime();
    const end = new Date('2026-01-01T10:01:15Z').getTime(); // 75 seconds -> 8 buckets

    const mockData = {
      startTime: start,
      endTime: end,
      durationSeconds: 75,
      focusedSeconds: 75,
      readingSeconds: 0,
      distractedSeconds: 0,
      drowsySeconds: 0,
      awaySeconds: 0,
      timeline: 'FFF', // only 3 characters, needs padding to 8
      events: [],
    };

    const payload = buildSessionPayload(mockData);
    expect(payload.timeline.length).toBe(8);
    expect(payload.timeline).toBe('FFFFFFFF');
    expect(payload.timeline).toMatch(/^[FRDZA]+$/);
  });

  it('truncates events to 500 and notes to 500 characters', () => {
    const start = new Date('2026-01-01T10:00:00Z').getTime();
    const end = new Date('2026-01-01T10:10:00Z').getTime(); // 600s

    const events = [];
    for (let i = 0; i < 600; i++) {
      events.push({ type: 'yawn', offset_seconds: i % 600 });
    }

    const longNotes = 'A'.repeat(600);

    const payload = buildSessionPayload(
      {
        startTime: start,
        endTime: end,
        durationSeconds: 600,
        focusedSeconds: 600,
        timeline: 'F'.repeat(60),
        events,
      },
      { notes: longNotes }
    );

    expect(payload.events.length).toBe(500);
    expect(payload.notes.length).toBe(500);
  });
});
