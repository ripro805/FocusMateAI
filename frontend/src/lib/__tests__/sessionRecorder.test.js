import { describe, it, expect, beforeEach } from 'vitest';
import { SessionRecorder, ALLOWED_EVENT_TYPES } from '../sessionRecorder.js';

describe('SessionRecorder', () => {
  let recorder;

  beforeEach(() => {
    recorder = new SessionRecorder();
  });

  it('initializes with clean default values', () => {
    const data = recorder.getData();
    expect(data.durationSeconds).toBe(0);
    expect(data.focusedSeconds).toBe(0);
    expect(data.readingSeconds).toBe(0);
    expect(data.distractedSeconds).toBe(0);
    expect(data.drowsySeconds).toBe(0);
    expect(data.awaySeconds).toBe(0);
    expect(data.timeline).toBe('');
    expect(data.events).toEqual([]);
    expect(recorder.isEligibleForSave()).toBe(false);
  });

  it('tracks elapsed delta seconds across different states', () => {
    const start = 1000000;
    recorder.start(start);

    // 5 seconds focused
    recorder.tick(start + 5000, 'focused');
    // 3 seconds reading
    recorder.tick(start + 8000, 'reading');
    // 2 seconds distracted
    recorder.tick(start + 10000, 'distracted');

    const data = recorder.getData();
    expect(data.focusedSeconds).toBe(5);
    expect(data.readingSeconds).toBe(3);
    expect(data.distractedSeconds).toBe(2);
    expect(data.longestFocusStreakSeconds).toBe(8); // focused (5) + reading (3)
  });

  it('generates 10-second timeline bucket character based on dominant state', () => {
    const start = 1000000;
    recorder.start(start);

    // 6 seconds focused + 4 seconds distracted = 10 seconds total -> dominant 'F'
    recorder.tick(start + 6000, 'focused');
    recorder.tick(start + 10000, 'distracted');

    expect(recorder.timeline).toBe('F');

    // Next 10 seconds: 8 seconds drowsy + 2 seconds reading -> dominant 'Z'
    recorder.tick(start + 18000, 'drowsy');
    recorder.tick(start + 20000, 'reading');

    expect(recorder.timeline).toBe('FZ');
  });

  it('records discrete events and caps them at 500', () => {
    const start = 1000000;
    recorder.start(start);

    recorder.recordEvent('yawn', { mar: 0.75 }, start + 5000);
    recorder.recordEvent('alert_l1', { level: 1 }, start + 12000);
    recorder.recordEvent('invalid_type', {}, start + 15000); // should be ignored

    const data = recorder.getData();
    expect(data.events.length).toBe(2);
    expect(data.events[0]).toEqual({
      type: 'yawn',
      offset_seconds: 5,
      payload: { mar: 0.75 },
    });
    expect(data.events[1].type).toBe('alert_l1');
    expect(data.yawnCount).toBe(1);
    expect(data.alertsLevel1).toBe(1);

    // Test cap at 500
    for (let i = 0; i < 600; i++) {
      recorder.recordEvent('microsleep', null, start + 20000);
    }
    expect(recorder.events.length).toBe(500);
  });

  it('determines save eligibility based on 30s threshold', () => {
    const start = 1000000;
    recorder.start(start);

    recorder.tick(start + 20000, 'focused');
    expect(recorder.isEligibleForSave()).toBe(false);

    recorder.tick(start + 35000, 'focused');
    expect(recorder.isEligibleForSave()).toBe(true);

    recorder.stop(start + 35000);
    expect(recorder.isEligibleForSave()).toBe(true);
  });

  it('serializes and deserializes state accurately for crash drafts', () => {
    const start = 1000000;
    recorder.start(start);
    recorder.tick(start + 15000, 'reading');
    recorder.recordBlink();
    recorder.recordBlink();
    recorder.recordEvent('yawn', null, start + 10000);

    const serialized = recorder.serialize();
    expect(serialized.isRecording).toBe(true);
    expect(serialized.blinkCount).toBe(2);
    expect(serialized.yawnCount).toBe(1);

    const restored = new SessionRecorder();
    restored.deserialize(serialized);

    const data = restored.getData();
    expect(data.readingSeconds).toBe(15);
    expect(data.blinkCount).toBe(2);
    expect(data.yawnCount).toBe(1);
    expect(data.events.length).toBe(1);
  });
});
