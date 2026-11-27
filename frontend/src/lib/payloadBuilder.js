/**
 * FocusMate AI - Payload Builder
 * Prepares and validates session recording data for the backend REST API,
 * ensuring strict time balancing, timeline bucket alignment, and payload caps.
 */

export function generateUUID() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function detectDeviceType() {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent.toLowerCase();
  if (/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(ua)) {
    return 'tablet';
  }
  if (/mobile|iphone|ipod|blackberry|iemobile|kindle/i.test(ua)) {
    return 'mobile';
  }
  return 'desktop';
}

/**
 * Builds and validates a StudySession payload conforming to the backend DRF serializer.
 *
 * @param {object} recorderData - output from SessionRecorder.getData()
 * @param {object} options - session options { subjectId, sensitivity, gentleMode, calibrated, notes, clientId, deviceType }
 * @returns {object} validated payload ready for POST /api/v1/sessions/
 */
export function buildSessionPayload(recorderData, options = {}) {
  const startedAt = new Date(recorderData.startTime || Date.now() - 30000).toISOString();
  const endedAt = new Date(recorderData.endTime || Date.now()).toISOString();

  const startMs = new Date(startedAt).getTime();
  const endMs = new Date(endedAt).getTime();
  let durationSeconds = Math.max(30, Math.round((endMs - startMs) / 1000));

  // Cap at 12 hours (43200s)
  if (durationSeconds > 43200) {
    durationSeconds = 43200;
  }

  let focused = Math.max(0, Math.round(recorderData.focusedSeconds || 0));
  let reading = Math.max(0, Math.round(recorderData.readingSeconds || 0));
  let distracted = Math.max(0, Math.round(recorderData.distractedSeconds || 0));
  let drowsy = Math.max(0, Math.round(recorderData.drowsySeconds || 0));
  let away = Math.max(0, Math.round(recorderData.awaySeconds || 0));

  // Strict time balance: sum must exactly equal durationSeconds
  const currentSum = focused + reading + distracted + drowsy + away;
  const diff = durationSeconds - currentSum;

  if (diff !== 0) {
    // Distribute difference into focused (if it stays non-negative), else away
    if (focused + diff >= 0) {
      focused += diff;
    } else {
      away = Math.max(0, away + diff);
    }
  }

  // Ensure timeline length matches Math.ceil(durationSeconds / 10)
  const targetTimelineLen = Math.ceil(durationSeconds / 10);
  let timeline = (recorderData.timeline || '').replace(/[^FRDZA]/g, '');

  if (timeline.length < targetTimelineLen) {
    // Pad with dominant state character
    const dominantChar = focused >= (distracted + drowsy) ? 'F' : 'A';
    timeline = timeline.padEnd(targetTimelineLen, dominantChar);
  } else if (timeline.length > targetTimelineLen) {
    timeline = timeline.slice(0, targetTimelineLen);
  }

  // Sanitize events (max 500)
  const events = (recorderData.events || [])
    .slice(0, 500)
    .map((evt) => ({
      type: evt.type,
      offset_seconds: Math.min(durationSeconds, Math.max(0, evt.offset_seconds || 0)),
      payload: evt.payload || null,
    }));

  const clientId = options.clientId || generateUUID();
  const deviceType = options.deviceType || detectDeviceType();
  const sensitivity = ['low', 'medium', 'high'].includes(options.sensitivity)
    ? options.sensitivity
    : 'medium';

  return {
    client_id: clientId,
    subject: options.subjectId ? Number(options.subjectId) : null,
    task: options.taskId || null,
    started_at: startedAt,
    ended_at: endedAt,
    duration_seconds: durationSeconds,
    focused_seconds: focused,
    reading_seconds: reading,
    distracted_seconds: distracted,
    drowsy_seconds: drowsy,
    away_seconds: away,
    longest_focus_streak_seconds: Math.min(
      durationSeconds,
      Math.max(0, Math.round(recorderData.longestFocusStreakSeconds || 0))
    ),
    blink_count: Math.max(0, Math.round(recorderData.blinkCount || 0)),
    yawn_count: Math.max(0, Math.round(recorderData.yawnCount || 0)),
    microsleep_count: Math.max(0, Math.round(recorderData.microsleepCount || 0)),
    avg_perclos: Math.min(1.0, Math.max(0.0, Number((recorderData.avgPerclos || 0).toFixed(4)))),
    max_perclos: Math.min(1.0, Math.max(0.0, Number((recorderData.maxPerclos || 0).toFixed(4)))),
    alerts_level1: Math.max(0, Math.round(recorderData.alertsLevel1 || 0)),
    alerts_level2: Math.max(0, Math.round(recorderData.alertsLevel2 || 0)),
    alerts_level3: Math.max(0, Math.round(recorderData.alertsLevel3 || 0)),
    phone_seconds: recorderData.phone_seconds !== undefined ? recorderData.phone_seconds : null,
    phone_count: recorderData.phone_count !== undefined ? recorderData.phone_count : null,
    phone_detection_active_seconds: recorderData.phone_detection_active_seconds !== undefined ? recorderData.phone_detection_active_seconds : null,
    phone_frames_checked: recorderData.phone_frames_checked !== undefined ? recorderData.phone_frames_checked : null,
    phone_visible_idle_seconds: recorderData.phone_visible_idle_seconds !== undefined ? recorderData.phone_visible_idle_seconds : null,
    phone_allowed_seconds: recorderData.phone_allowed_seconds !== undefined ? recorderData.phone_allowed_seconds : null,
    phone_model_version: recorderData.phone_model_version !== undefined ? recorderData.phone_model_version : null,
    web_tracking_active_seconds: recorderData.web_tracking_active_seconds !== undefined ? recorderData.web_tracking_active_seconds : null,
    web_study_seconds: recorderData.web_study_seconds !== undefined ? recorderData.web_study_seconds : null,
    web_mixed_seconds: recorderData.web_mixed_seconds !== undefined ? recorderData.web_mixed_seconds : null,
    web_offtask_seconds: recorderData.web_offtask_seconds !== undefined ? recorderData.web_offtask_seconds : null,
    web_neutral_seconds: recorderData.web_neutral_seconds !== undefined ? recorderData.web_neutral_seconds : null,
    web_outside_seconds: recorderData.web_outside_seconds !== undefined ? recorderData.web_outside_seconds : null,
    web_hidden_distraction_seconds: recorderData.web_hidden_distraction_seconds !== undefined ? recorderData.web_hidden_distraction_seconds : null,
    web_allowed_seconds: recorderData.web_allowed_seconds !== undefined ? recorderData.web_allowed_seconds : null,
    web_tab_switches: recorderData.web_tab_switches !== undefined ? recorderData.web_tab_switches : null,
    web_offtask_episodes: recorderData.web_offtask_episodes !== undefined ? recorderData.web_offtask_episodes : null,
    web_nudges_shown: recorderData.web_nudges_shown !== undefined ? recorderData.web_nudges_shown : null,
    web_nudges_dismissed: recorderData.web_nudges_dismissed !== undefined ? recorderData.web_nudges_dismissed : null,
    web_counted_as_distracted: recorderData.web_counted_as_distracted !== undefined ? recorderData.web_counted_as_distracted : null,
    extension_version: recorderData.extension_version !== undefined ? recorderData.extension_version : null,
    sensitivity,
    gentle_mode: Boolean(options.gentleMode),
    calibrated: Boolean(options.calibrated),
    pomodoro_run_id: options.pomodoroRunId || null,
    pomodoro_index: options.pomodoroIndex !== undefined && options.pomodoroIndex !== null ? Number(options.pomodoroIndex) : null,
    planned_seconds: options.plannedSeconds !== undefined && options.plannedSeconds !== null ? Number(options.plannedSeconds) : null,
    ended_early: Boolean(options.endedEarly),
    breaks_taken: options.breaksTaken ? Number(options.breaksTaken) : 0,
    device_type: deviceType,
    app_version: '1.4.0',
    timeline,
    events,
    notes: (options.notes || '').slice(0, 500),
  };
}
