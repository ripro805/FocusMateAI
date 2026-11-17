/**
 * FocusMate AI - Timeline Decoding & Bucket Distribution
 * Decodes run-length timeline segments, extracts auto moments, and distributes buckets
 * into local hours and dates matching backend behavior.
 */
import { getLocalParts } from './tz.js';

export const STATE_MAP = {
  F: 'focused',
  R: 'reading',
  D: 'distracted',
  Z: 'drowsy',
  A: 'away',
};

export const STATE_COLORS = {
  focused: '#10B981',    // Emerald 500
  reading: '#06B6D4',    // Cyan 500
  distracted: '#F59E0B', // Amber 500
  drowsy: '#F43F5E',     // Rose 500
  away: '#64748B',       // Slate 500
};

/**
 * Decodes a timeline string into run-length segments:
 * [{ state, start_offset, seconds }, ...]
 */
export function decodeTimelineSegments(timeline, durationSeconds = null) {
  if (!timeline || typeof timeline !== 'string' || timeline.length === 0) {
    return [];
  }

  const segments = [];
  let currentChar = timeline[0];
  let count = 0;
  let startBucket = 0;

  for (let idx = 0; idx < timeline.length; idx++) {
    const char = timeline[idx];
    if (char === currentChar) {
      count += 1;
    } else {
      segments.push({
        state: STATE_MAP[currentChar] || 'away',
        start_offset: startBucket * 10,
        seconds: count * 10,
      });
      currentChar = char;
      count = 1;
      startBucket = idx;
    }
  }

  // Final segment
  let segSeconds = count * 10;
  if (durationSeconds !== null && durationSeconds > 0) {
    const prevSum = segments.reduce((sum, s) => sum + s.seconds, 0);
    segSeconds = Math.max(1, durationSeconds - prevSum);
  }

  segments.push({
    state: STATE_MAP[currentChar] || 'away',
    start_offset: startBucket * 10,
    seconds: segSeconds,
  });

  return segments;
}

/**
 * Finds 3 significant analytical moments:
 * 1. longest_focus_run
 * 2. longest_distraction_run
 * 3. first_drowsy_moment
 */
export function extractTimelineMoments(segments, events = []) {
  let longestFocusRun = null;
  let longestDistractionRun = null;
  let firstDrowsyMoment = null;

  let currentFocus = null;

  for (const seg of segments) {
    const isFocus = seg.state === 'focused' || seg.state === 'reading';
    if (isFocus) {
      if (!currentFocus) {
        currentFocus = {
          state: seg.state,
          start_offset: seg.start_offset,
          seconds: seg.seconds,
        };
      } else {
        currentFocus.seconds += seg.seconds;
      }
    } else {
      if (currentFocus) {
        if (!longestFocusRun || currentFocus.seconds > longestFocusRun.seconds) {
          longestFocusRun = { ...currentFocus };
        }
        currentFocus = null;
      }
    }

    if (seg.state === 'distracted') {
      if (!longestDistractionRun || seg.seconds > longestDistractionRun.seconds) {
        longestDistractionRun = {
          state: 'distracted',
          start_offset: seg.start_offset,
          seconds: seg.seconds,
        };
      }
    }

    if (seg.state === 'drowsy' && !firstDrowsyMoment) {
      firstDrowsyMoment = {
        state: 'drowsy',
        start_offset: seg.start_offset,
        seconds: seg.seconds,
      };
    }
  }

  if (currentFocus) {
    if (!longestFocusRun || currentFocus.seconds > longestFocusRun.seconds) {
      longestFocusRun = { ...currentFocus };
    }
  }

  // Check discrete events if first drowsy moment occurred earlier
  if (Array.isArray(events)) {
    for (const evt of events) {
      const type = evt.type;
      const offset = typeof evt.offset_seconds === 'number' ? evt.offset_seconds : null;
      if (['yawn', 'microsleep', 'nod_off'].includes(type) && offset !== null) {
        if (!firstDrowsyMoment || offset < firstDrowsyMoment.start_offset) {
          firstDrowsyMoment = {
            state: 'drowsy',
            type,
            start_offset: offset,
            seconds: 10,
          };
          break;
        }
      }
    }
  }

  return {
    longest_focus_run: longestFocusRun,
    longest_distraction_run: longestDistractionRun,
    first_drowsy_moment: firstDrowsyMoment,
  };
}

/**
 * Distributes each 10s bucket of a session into its local (dateStr, hour, weekday, char, secs).
 */
export function* distributeSessionBuckets(session, tz = 'Asia/Dhaka') {
  const startMs = new Date(session.started_at).getTime();
  const timeline = session.timeline || '';
  const totalBuckets = timeline.length;
  const duration = session.duration_seconds || totalBuckets * 10;

  for (let idx = 0; idx < totalBuckets; idx++) {
    const bucketTime = new Date(startMs + idx * 10000);
    const local = getLocalParts(bucketTime, tz);

    const secs = idx === totalBuckets - 1 ? Math.max(1, duration - idx * 10) : 10;

    yield {
      dateStr: local.dateStr,
      hour: local.hour,
      weekday: local.weekday,
      char: timeline[idx],
      secs,
    };
  }
}
