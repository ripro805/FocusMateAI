/**
 * FocusMate AI - Pure Analytics Engine
 * Computes all dashboard metrics, heatmaps, breakdowns, and reports locally from session objects.
 * Guarantees 100% parity with Django backend AnalyticsService.
 */

import {
  getDefaultTimezone,
  getLocalParts,
  getLocalDate,
  parseDateRange,
  getIsoWeekBoundaries,
} from './tz.js';
import {
  decodeTimelineSegments,
  extractTimelineMoments,
  distributeSessionBuckets,
} from './timeline.js';
import { generateInsights } from './insights.js';

export {
  decodeTimelineSegments,
  extractTimelineMoments,
  distributeSessionBuckets,
  generateInsights,
  parseDateRange,
  getDefaultTimezone,
  getLocalParts,
  getLocalDate,
};

function filterSessions(sessions, rangeStr, subjectId, tz) {
  const { startDateStr, endDateStr } = parseDateRange(rangeStr, tz);

  return sessions.filter((s) => {
    if (subjectId !== null && subjectId !== undefined && subjectId !== '') {
      if (subjectId === 0 || String(subjectId).toLowerCase() === 'null') {
        if (s.subject !== null && s.subject !== undefined) return false;
      } else {
        const sSubId = typeof s.subject === 'object' && s.subject ? s.subject.id : s.subject;
        if (Number(sSubId) !== Number(subjectId)) return false;
      }
    }

    if (startDateStr && endDateStr) {
      const sDateStr = getLocalDate(s.started_at, tz);
      if (sDateStr < startDateStr || sDateStr > endDateStr) {
        return false;
      }
    }

    return true;
  });
}

export function computePeriodOverview(sessions, tz, dailyGoalMinutes = 120) {
  if (!sessions || sessions.length === 0) {
    return {
      total_seconds: 0,
      focused_seconds: 0,
      weighted_focus_score: 0.0,
      sessions_count: 0,
      avg_session_seconds: 0,
      longest_session_seconds: 0,
      best_focus_streak_seconds: 0,
      total_yawns: 0,
      total_microsleeps: 0,
      total_alerts: { l1: 0, l2: 0, l3: 0, total: 0 },
      days_studied: 0,
      goal_hit_days: 0,
    };
  }

  const totalSec = sessions.reduce((acc, s) => acc + (s.duration_seconds || 0), 0);
  const focusedSec = sessions.reduce(
    (acc, s) => acc + ((s.focused_seconds || 0) + (s.reading_seconds || 0)),
    0
  );
  const weightedScore = totalSec > 0 ? Number(((focusedSec / totalSec) * 100).toFixed(1)) : 0.0;

  // Day-level grouping
  const dailySecs = {};
  for (const s of sessions) {
    const dStr = getLocalDate(s.started_at, tz);
    dailySecs[dStr] = (dailySecs[dStr] || 0) + (s.duration_seconds || 0);
  }

  const daysStudied = Object.keys(dailySecs).length;
  const goalSec = dailyGoalMinutes * 60;
  const goalHitDays = Object.values(dailySecs).filter((sec) => sec >= goalSec && goalSec > 0).length;

  const l1 = sessions.reduce((acc, s) => acc + (s.alerts_level1 || 0), 0);
  const l2 = sessions.reduce((acc, s) => acc + (s.alerts_level2 || 0), 0);
  const l3 = sessions.reduce((acc, s) => acc + (s.alerts_level3 || 0), 0);

  return {
    total_seconds: totalSec,
    focused_seconds: focusedSec,
    weighted_focus_score: weightedScore,
    sessions_count: sessions.length,
    avg_session_seconds: Math.round(totalSec / sessions.length),
    longest_session_seconds: Math.max(...sessions.map((s) => s.duration_seconds || 0), 0),
    best_focus_streak_seconds: Math.max(...sessions.map((s) => s.longest_focus_streak_seconds || 0), 0),
    total_yawns: sessions.reduce((acc, s) => acc + (s.yawn_count || 0), 0),
    total_microsleeps: sessions.reduce((acc, s) => acc + (s.microsleep_count || 0), 0),
    total_alerts: {
      l1,
      l2,
      l3,
      total: l1 + l2 + l3,
    },
    days_studied: daysStudied,
    goal_hit_days: goalHitDays,
  };
}

export function computeOverview(sessions, rangeStr = '30d', subjectId = null, tz = 'Asia/Dhaka', dailyGoalMinutes = 120) {
  const currentSessions = filterSessions(sessions, rangeStr, subjectId, tz);
  const currMetrics = computePeriodOverview(currentSessions, tz, dailyGoalMinutes);

  const { prevStartDateStr, prevEndDateStr, daysCount } = parseDateRange(rangeStr, tz);

  let prevMetrics = null;
  let delta = null;

  if (prevStartDateStr && prevEndDateStr) {
    const prevSessions = sessions.filter((s) => {
      if (subjectId !== null && subjectId !== undefined && subjectId !== '') {
        const sSubId = typeof s.subject === 'object' && s.subject ? s.subject.id : s.subject;
        if (Number(sSubId) !== Number(subjectId)) return false;
      }
      const sDateStr = getLocalDate(s.started_at, tz);
      return sDateStr >= prevStartDateStr && sDateStr <= prevEndDateStr;
    });

    prevMetrics = computePeriodOverview(prevSessions, tz, dailyGoalMinutes);

    delta = {};
    const keys = [
      'total_seconds',
      'focused_seconds',
      'weighted_focus_score',
      'sessions_count',
      'avg_session_seconds',
      'days_studied',
      'goal_hit_days',
    ];

    for (const k of keys) {
      const cVal = currMetrics[k];
      const pVal = prevMetrics[k];
      if (cVal !== null && cVal !== undefined && pVal !== null && pVal !== undefined) {
        const diff = cVal - pVal;
        const pct = pVal > 0 ? Number(((diff / pVal) * 100).toFixed(1)) : cVal > 0 ? 100.0 : 0.0;
        delta[k] = {
          absolute: typeof diff === 'number' && !Number.isInteger(diff) ? Number(diff.toFixed(1)) : diff,
          percent: pct,
        };
      } else {
        delta[k] = null;
      }
    }
  }

  return {
    range: rangeStr,
    days_in_range: daysCount,
    ...currMetrics,
    previous: prevMetrics,
    delta,
  };
}

export function computeDaily(sessions, rangeStr = '30d', subjectId = null, tz = 'Asia/Dhaka') {
  const { startDateStr, endDateStr, daysCount } = parseDateRange(rangeStr, tz);
  const currentSessions = filterSessions(sessions, rangeStr, subjectId, tz);

  let startD = startDateStr;
  let endD = endDateStr;

  if (!daysCount) {
    if (currentSessions.length > 0) {
      const dates = currentSessions.map((s) => getLocalDate(s.started_at, tz)).sort();
      startD = dates[0];
      endD = dates[dates.length - 1];
    } else {
      const ref = new Date();
      endD = getLocalDate(ref, tz);
      startD = getLocalDate(ref.getTime() - 29 * 86400000, tz);
    }
  }

  // Initialize day rows
  const dailyMap = {};
  let cur = new Date(startD + 'T00:00:00Z');
  const endLimit = new Date(endD + 'T00:00:00Z');

  while (cur.getTime() <= endLimit.getTime()) {
    const dStr = cur.toISOString().slice(0, 10);
    dailyMap[dStr] = {
      date: dStr,
      study_seconds: 0,
      focused_time: 0,
      focus_score: null,
      sessions_count: 0,
      drowsy_seconds: 0,
      distracted_seconds: 0,
    };
    cur.setUTCDate(cur.getUTCDate() + 1);
  }

  for (const s of currentSessions) {
    const sDate = getLocalDate(s.started_at, tz);
    if (dailyMap[sDate]) {
      dailyMap[sDate].sessions_count += 1;
    }

    for (const b of distributeSessionBuckets(s, tz)) {
      if (dailyMap[b.dateStr]) {
        const row = dailyMap[b.dateStr];
        row.study_seconds += b.secs;
        if (b.char === 'F' || b.char === 'R') {
          row.focused_time += b.secs;
        } else if (b.char === 'D') {
          row.distracted_seconds += b.secs;
        } else if (b.char === 'Z') {
          row.drowsy_seconds += b.secs;
        }
      }
    }
  }

  return Object.keys(dailyMap)
    .sort()
    .map((k) => {
      const row = dailyMap[k];
      if (row.study_seconds > 0) {
        row.focus_score = Number(((row.focused_time / row.study_seconds) * 100).toFixed(1));
      } else {
        row.focus_score = null;
      }
      return row;
    });
}

export function computeStateSplit(sessions, rangeStr = '30d', subjectId = null, tz = 'Asia/Dhaka') {
  const currentSessions = filterSessions(sessions, rangeStr, subjectId, tz);
  return {
    focused: currentSessions.reduce((acc, s) => acc + (s.focused_seconds || 0), 0),
    reading: currentSessions.reduce((acc, s) => acc + (s.reading_seconds || 0), 0),
    distracted: currentSessions.reduce((acc, s) => acc + (s.distracted_seconds || 0), 0),
    drowsy: currentSessions.reduce((acc, s) => acc + (s.drowsy_seconds || 0), 0),
    away: currentSessions.reduce((acc, s) => acc + (s.away_seconds || 0), 0),
  };
}

export function computeHourly(sessions, rangeStr = '30d', subjectId = null, tz = 'Asia/Dhaka') {
  const currentSessions = filterSessions(sessions, rangeStr, subjectId, tz);

  const hourly = Array.from({ length: 24 }, (_, h) => ({
    hour: h,
    study_seconds: 0,
    focused_time: 0,
    drowsy_seconds: 0,
    distracted_seconds: 0,
    focus_score: null,
  }));

  for (const s of currentSessions) {
    for (const b of distributeSessionBuckets(s, tz)) {
      const row = hourly[b.hour];
      row.study_seconds += b.secs;
      if (b.char === 'F' || b.char === 'R') {
        row.focused_time += b.secs;
      } else if (b.char === 'D') {
        row.distracted_seconds += b.secs;
      } else if (b.char === 'Z') {
        row.drowsy_seconds += b.secs;
      }
    }
  }

  for (const r of hourly) {
    if (r.study_seconds >= 600) {
      r.focus_score = Number(((r.focused_time / r.study_seconds) * 100).toFixed(1));
    } else {
      r.focus_score = null;
    }
  }

  const windows = [];
  for (let h = 0; h < 24; h++) {
    const wHours = [h, (h + 1) % 24, (h + 2) % 24];
    const tot = wHours.reduce((acc, idx) => acc + hourly[idx].study_seconds, 0);
    const foc = wHours.reduce((acc, idx) => acc + hourly[idx].focused_time, 0);

    if (tot >= 600) {
      windows.push({
        start_hour: h,
        end_hour: (h + 3) % 24,
        study_seconds: tot,
        focus_score: Number(((foc / tot) * 100).toFixed(1)),
      });
    }
  }

  windows.sort((a, b) => b.focus_score - a.focus_score);
  const bestHours = windows.slice(0, 3);
  const worstHours = windows.slice(-3).reverse();

  return {
    hourly,
    best_hours: bestHours,
    worst_hours: worstHours,
  };
}

export function computeWeekdayHour(sessions, rangeStr = '30d', subjectId = null, tz = 'Asia/Dhaka') {
  const currentSessions = filterSessions(sessions, rangeStr, subjectId, tz);

  const grid = {};
  for (let w = 0; w < 7; w++) {
    for (let h = 0; h < 24; h++) {
      grid[`${w}-${h}`] = { study_seconds: 0, focused_time: 0 };
    }
  }

  for (const s of currentSessions) {
    for (const b of distributeSessionBuckets(s, tz)) {
      const key = `${b.weekday}-${b.hour}`;
      if (grid[key]) {
        grid[key].study_seconds += b.secs;
        if (b.char === 'F' || b.char === 'R') {
          grid[key].focused_time += b.secs;
        }
      }
    }
  }

  const matrix = [];
  for (let w = 0; w < 7; w++) {
    for (let h = 0; h < 24; h++) {
      const cell = grid[`${w}-${h}`];
      const secs = cell.study_seconds;
      const score = secs >= 600 ? Number(((cell.focused_time / secs) * 100).toFixed(1)) : null;
      matrix.push({
        weekday: w,
        hour: h,
        study_seconds: secs,
        focus_score: score,
      });
    }
  }

  return matrix;
}

export function computeHeatmap(sessions, tz = 'Asia/Dhaka', dailyGoalMinutes = 120) {
  const now = new Date();
  const todayStr = getLocalDate(now, tz);
  const startMs = now.getTime() - 181 * 86400000;
  const startDateStr = getLocalDate(startMs, tz);

  const dayMap = {};
  let cur = new Date(startDateStr + 'T00:00:00Z');
  const endLimit = new Date(todayStr + 'T00:00:00Z');

  while (cur.getTime() <= endLimit.getTime()) {
    const dStr = cur.toISOString().slice(0, 10);
    dayMap[dStr] = 0;
    cur.setUTCDate(cur.getUTCDate() + 1);
  }

  for (const s of sessions) {
    for (const b of distributeSessionBuckets(s, tz)) {
      if (dayMap[b.dateStr] !== undefined) {
        dayMap[b.dateStr] += b.secs;
      }
    }
  }

  const nonZero = Object.values(dayMap).filter((v) => v > 0).sort((a, b) => a - b);
  let q1 = 900;
  let q2 = 1800;
  let q3 = 3600;

  if (nonZero.length > 0) {
    const n = nonZero.length;
    const getP = (p) => {
      const idx = (n - 1) * p;
      const lower = Math.floor(idx);
      const upper = Math.ceil(idx);
      if (lower === upper) return nonZero[lower];
      return nonZero[lower] * (upper - idx) + nonZero[upper] * (idx - lower);
    };
    q1 = getP(0.25);
    q2 = getP(0.5);
    q3 = getP(0.75);
    if (q2 <= q1) q2 = q1 + 1;
    if (q3 <= q2) q3 = q2 + 1;
  }

  const goalSec = dailyGoalMinutes * 60;
  const cells = Object.keys(dayMap)
    .sort()
    .map((d) => {
      const sec = dayMap[d];
      let level = 0;
      if (sec > 0) {
        if (sec <= q1) level = 1;
        else if (sec <= q2) level = 2;
        else if (sec <= q3) level = 3;
        else level = 4;
      }
      return {
        date: d,
        study_seconds: sec,
        level,
        goal_hit: Boolean(sec >= goalSec && goalSec > 0),
      };
    });

  return {
    days: cells,
    quantiles: {
      q1_seconds: Math.round(q1),
      q2_seconds: Math.round(q2),
      q3_seconds: Math.round(q3),
    },
  };
}

export function computeSubjects(sessions, rangeStr = '30d', tz = 'Asia/Dhaka') {
  const currentSessions = filterSessions(sessions, rangeStr, null, tz);
  const subMap = {};

  for (const s of currentSessions) {
    let sid = null;
    let name = 'No subject';
    let color = '#94A3B8';

    if (s.subject) {
      if (typeof s.subject === 'object') {
        sid = s.subject.id;
        name = s.subject.name || name;
        color = s.subject.color || color;
      } else {
        sid = s.subject;
        name = s.subject_name || name;
        color = s.subject_color || color;
      }
    } else if (s.subject_name) {
      name = s.subject_name;
      color = s.subject_color || color;
    }

    if (!subMap[sid]) {
      subMap[sid] = {
        subject_id: sid,
        name,
        color,
        study_seconds: 0,
        focused_seconds: 0,
        drowsy_seconds: 0,
        distracted_seconds: 0,
        sessions_count: 0,
      };
    }

    const entry = subMap[sid];
    entry.study_seconds += s.duration_seconds || 0;
    entry.focused_seconds += (s.focused_seconds || 0) + (s.reading_seconds || 0);
    entry.drowsy_seconds += s.drowsy_seconds || 0;
    entry.distracted_seconds += s.distracted_seconds || 0;
    entry.sessions_count += 1;
  }

  const result = Object.values(subMap).map((entry) => {
    const tot = entry.study_seconds;
    return {
      subject_id: entry.subject_id,
      name: entry.name,
      color: entry.color,
      study_seconds: tot,
      focus_score: tot > 0 ? Number(((entry.focused_seconds / tot) * 100).toFixed(1)) : null,
      sessions_count: entry.sessions_count,
      drowsy_share: tot > 0 ? Number(((entry.drowsy_seconds / tot) * 100).toFixed(1)) : 0.0,
      distracted_share: tot > 0 ? Number(((entry.distracted_seconds / tot) * 100).toFixed(1)) : 0.0,
    };
  });

  result.sort((a, b) => b.study_seconds - a.study_seconds);
  return result;
}

export function computeDurationBuckets(sessions, rangeStr = '30d', subjectId = null, tz = 'Asia/Dhaka') {
  const currentSessions = filterSessions(sessions, rangeStr, subjectId, tz);

  const defs = [
    { bucket: '<15m', min: 0, max: 900 },
    { bucket: '15-30m', min: 900, max: 1800 },
    { bucket: '30-60m', min: 1800, max: 3600 },
    { bucket: '60-90m', min: 3600, max: 5400 },
    { bucket: '>90m', min: 5400, max: 1000000 },
  ];

  const map = {};
  for (const d of defs) {
    map[d.bucket] = { sessions_count: 0, study_seconds: 0, focused_seconds: 0 };
  }

  for (const s of currentSessions) {
    const dur = s.duration_seconds || 0;
    for (const d of defs) {
      if (dur >= d.min && dur < d.max) {
        map[d.bucket].sessions_count += 1;
        map[d.bucket].study_seconds += dur;
        map[d.bucket].focused_seconds += (s.focused_seconds || 0) + (s.reading_seconds || 0);
        break;
      }
    }
  }

  return defs.map((d) => {
    const data = map[d.bucket];
    return {
      bucket: d.bucket,
      sessions_count: data.sessions_count,
      avg_weighted_score:
        data.study_seconds > 0
          ? Number(((data.focused_seconds / data.study_seconds) * 100).toFixed(1))
          : null,
      total_seconds: data.study_seconds,
    };
  });
}

export function computeInsights(sessions, rangeStr = '30d', subjectId = null, tz = 'Asia/Dhaka', dailyGoalMinutes = 120) {
  const overview = computeOverview(sessions, rangeStr, subjectId, tz, dailyGoalMinutes);
  const hourlyData = computeHourly(sessions, rangeStr, subjectId, tz);
  const subjects = computeSubjects(sessions, rangeStr, tz);
  const buckets = computeDurationBuckets(sessions, rangeStr, subjectId, tz);

  const currentSessions = filterSessions(sessions, rangeStr, subjectId, tz);

  const shortSessions = currentSessions.filter((s) => (s.duration_seconds || 0) <= 3600);
  const longSessions = currentSessions.filter((s) => (s.duration_seconds || 0) > 3600);

  let shortScore = null;
  if (shortSessions.length >= 2) {
    const sFoc = shortSessions.reduce((acc, s) => acc + (s.focused_seconds || 0) + (s.reading_seconds || 0), 0);
    const sTot = shortSessions.reduce((acc, s) => acc + (s.duration_seconds || 0), 0);
    shortScore = sTot > 0 ? Number(((sFoc / sTot) * 100).toFixed(1)) : null;
  }

  let longScore = null;
  if (longSessions.length >= 2) {
    const lFoc = longSessions.reduce((acc, s) => acc + (s.focused_seconds || 0) + (s.reading_seconds || 0), 0);
    const lTot = longSessions.reduce((acc, s) => acc + (s.duration_seconds || 0), 0);
    longScore = lTot > 0 ? Number(((lFoc / lTot) * 100).toFixed(1)) : null;
  }

  // Count late alerts
  let lateAlertsCount = 0;
  for (const s of currentSessions) {
    if (Array.isArray(s.events)) {
      for (const e of s.events) {
        if ((e.offset_seconds || 0) >= 2700 && ['alert_l2', 'alert_l3', 'microsleep', 'nod_off'].includes(e.type)) {
          lateAlertsCount += 1;
        }
      }
    }
  }

  const payload = {
    sessions_count: overview.sessions_count,
    days_studied: overview.days_studied,
    days_in_range: overview.days_in_range,
    total_seconds: overview.total_seconds,
    focused_seconds: overview.focused_seconds,
    drowsy_seconds: currentSessions.reduce((acc, s) => acc + (s.drowsy_seconds || 0), 0),
    weighted_focus_score: overview.weighted_focus_score,
    total_yawns: overview.total_yawns,
    total_microsleeps: overview.total_microsleeps,
    goal_hit_days: overview.goal_hit_days,
    hourly: hourlyData.hourly,
    subjects,
    duration_buckets: buckets,
    session_fatigue: {
      short_score: shortScore,
      long_score: longScore,
    },
    late_alerts_count: lateAlertsCount,
    previous: overview.previous,
  };

  return generateInsights(payload);
}

export function computeWeeklyReport(sessions, weekStr = null, tz = 'Asia/Dhaka', dailyGoalMinutes = 120) {
  const { week, startDateStr, endDateStr } = getIsoWeekBoundaries(weekStr, tz);

  const startD = new Date(startDateStr + 'T00:00:00Z');
  const prevStartMs = startD.getTime() - 7 * 86400000;
  const prevEndMs = prevStartMs + 6 * 86400000;
  const prevStartStr = new Date(prevStartMs).toISOString().slice(0, 10);
  const prevEndStr = new Date(prevEndMs).toISOString().slice(0, 10);

  const currSessions = sessions.filter((s) => {
    const sDate = getLocalDate(s.started_at, tz);
    return sDate >= startDateStr && sDate <= endDateStr;
  });

  const prevSessions = sessions.filter((s) => {
    const sDate = getLocalDate(s.started_at, tz);
    return sDate >= prevStartStr && sDate <= prevEndStr;
  });

  const currOverview = computePeriodOverview(currSessions, tz, dailyGoalMinutes);
  const prevOverview = computePeriodOverview(prevSessions, tz, dailyGoalMinutes);

  const dailyBreakdown = [];
  const goalHitDaysArr = [];
  let bestDay = null;
  let worstDay = null;
  const goalSec = dailyGoalMinutes * 60;

  for (let offset = 0; offset < 7; offset++) {
    const dObj = new Date(startD.getTime() + offset * 86400000);
    const dStr = dObj.toISOString().slice(0, 10);

    const dSessions = currSessions.filter((s) => getLocalDate(s.started_at, tz) === dStr);
    const dTot = dSessions.reduce((acc, s) => acc + (s.duration_seconds || 0), 0);
    const dFoc = dSessions.reduce(
      (acc, s) => acc + (s.focused_seconds || 0) + (s.reading_seconds || 0),
      0
    );
    const dScore = dTot > 0 ? Number(((dFoc / dTot) * 100).toFixed(1)) : null;
    const isGoalHit = Boolean(dTot >= goalSec && goalSec > 0);

    const dayObj = {
      date: dStr,
      weekday: offset,
      study_seconds: dTot,
      focused_time: dFoc,
      focus_score: dScore,
      sessions_count: dSessions.length,
      goal_hit: isGoalHit,
    };

    dailyBreakdown.push(dayObj);
    goalHitDaysArr.push(isGoalHit);

    if (dTot > 0) {
      if (!bestDay || (dScore || 0) > (bestDay.focus_score || 0)) {
        bestDay = dayObj;
      }
      if (!worstDay || (dScore || 0) < (worstDay.focus_score || 0)) {
        worstDay = dayObj;
      }
    }
  }

  const hourlyRes = computeHourly(currSessions, '7d', null, tz);
  const bestHourWindow = hourlyRes.best_hours.length > 0 ? hourlyRes.best_hours[0] : null;

  const subjectsWeek = computeSubjects(currSessions, '7d', tz);
  const topSubject = subjectsWeek.length > 0 ? subjectsWeek[0] : null;

  const timeDelta = currOverview.total_seconds - prevOverview.total_seconds;
  const scoreDelta = Number((currOverview.weighted_focus_score - prevOverview.weighted_focus_score).toFixed(1));

  let highlightCode = 'HIGHLIGHT_STEADY_START';
  if (goalHitDaysArr.filter(Boolean).length >= 5) {
    highlightCode = 'HIGHLIGHT_GOAL_CRUSHED';
  } else if (currOverview.weighted_focus_score >= 80 && currOverview.total_seconds >= 7200) {
    highlightCode = 'HIGHLIGHT_FOCUS_CHAMPION';
  } else if (currOverview.days_studied >= 5) {
    highlightCode = 'HIGHLIGHT_CONSISTENT_WEEK';
  }

  const insights = computeInsights(currSessions, '7d', null, tz, dailyGoalMinutes).slice(0, 3);

  return {
    week,
    start_date: startDateStr,
    end_date: endDateStr,
    study_seconds: currOverview.total_seconds,
    focused_time: currOverview.focused_seconds,
    focus_score: currOverview.weighted_focus_score,
    days_studied: currOverview.days_studied,
    previous_week: {
      study_seconds: prevOverview.total_seconds,
      focused_time: prevOverview.focused_seconds,
      focus_score: prevOverview.weighted_focus_score,
    },
    delta: {
      study_seconds_delta: timeDelta,
      focus_score_delta: scoreDelta,
    },
    goal_hit_days: goalHitDaysArr,
    daily_breakdown: dailyBreakdown,
    best_day: bestDay,
    worst_day: worstDay,
    best_hour_window: bestHourWindow,
    top_subject: topSubject,
    insights,
    highlight_code: highlightCode,
  };
}

export function decodeTimeline(session) {
  if (!session) return null;
  const segments = decodeTimelineSegments(session.timeline, session.duration_seconds);
  const moments = extractTimelineMoments(segments, session.events || []);

  return {
    session_id: session.id || session.client_id,
    client_id: session.client_id,
    started_at: session.started_at,
    ended_at: session.ended_at,
    duration_seconds: session.duration_seconds,
    focus_score: session.focus_score,
    subject_id: session.subject_id || (session.subject ? session.subject.id : null),
    subject_name: session.subject_name || (session.subject ? session.subject.name : null),
    subject_color: session.subject_color || (session.subject ? session.subject.color : null),
    notes: session.notes,
    segments,
    events: session.events || [],
    moments,
  };
}

export function computePhoneAnalytics(sessions = [], rangeStr = '30d', subjectId = null, tz = 'Asia/Dhaka') {
  const { start, end } = parseDateRange(rangeStr, tz);
  const currentSessions = filterSessions(sessions, start, end, subjectId);
  const phoneSessions = currentSessions.filter((s) => s.phone_seconds !== null && s.phone_seconds !== undefined);

  const hasData = phoneSessions.length > 0;
  const totalPhoneSeconds = phoneSessions.reduce((acc, s) => acc + (s.phone_seconds || 0), 0);
  const totalDistractedSeconds = phoneSessions.reduce((acc, s) => acc + (s.distracted_seconds || 0), 0);
  const avgPhoneRatePct = totalDistractedSeconds > 0
    ? Number(((totalPhoneSeconds / totalDistractedSeconds) * 100).toFixed(1))
    : 0.0;
  const phoneFreeSessions = phoneSessions.filter(
    (s) => (s.phone_detection_active_seconds || 0) > 0 && (s.phone_seconds || 0) === 0
  ).length;

  const hourly = Array.from({ length: 24 }, (_, h) => ({ hour: h, phone_seconds: 0, sessions: 0 }));
  const subjectMap = {};

  for (const s of phoneSessions) {
    const subId = s.subject_id || (s.subject ? s.subject.id : 0) || 0;
    const subName = s.subject_name || (s.subject ? s.subject.name : 'Unassigned') || 'Unassigned';
    if (!subjectMap[subId]) {
      subjectMap[subId] = { subject_id: subId, subject_name: subName, phone_seconds: 0, study_seconds: 0 };
    }
    subjectMap[subId].phone_seconds += s.phone_seconds || 0;
    subjectMap[subId].study_seconds += s.duration_seconds || 0;

    const startH = new Date(s.started_at).getHours();
    hourly[startH].phone_seconds += s.phone_seconds || 0;
    hourly[startH].sessions += 1;
  }

  const bySubject = Object.values(subjectMap).map((sm) => ({
    subject_id: sm.subject_id,
    subject_name: sm.subject_name,
    phone_rate_pct: sm.study_seconds > 0 ? Number(((sm.phone_seconds / sm.study_seconds) * 100).toFixed(1)) : 0.0,
    phone_seconds: sm.phone_seconds,
  })).sort((a, b) => b.phone_rate_pct - a.phone_rate_pct);

  const dailyMap = {};
  for (const s of phoneSessions) {
    const dStr = getLocalDate(s.started_at, tz);
    if (!dailyMap[dStr]) dailyMap[dStr] = { phone_seconds: 0, distracted_seconds: 0 };
    dailyMap[dStr].phone_seconds += s.phone_seconds || 0;
    dailyMap[dStr].distracted_seconds += s.distracted_seconds || 0;
  }

  const trend = Object.keys(dailyMap).sort().map((d) => {
    const dist = dailyMap[d].distracted_seconds;
    const pSec = dailyMap[d].phone_seconds;
    return {
      date: d,
      phone_rate_pct: dist > 0 ? Number(((pSec / dist) * 100).toFixed(1)) : 0.0,
      phone_minutes: Number((pSec / 60).toFixed(1)),
    };
  });

  return {
    has_data: hasData,
    approximate: false,
    phone_sessions_count: phoneSessions.length,
    sessions_without_phone_data: currentSessions.length - phoneSessions.length,
    total_phone_seconds: totalPhoneSeconds,
    avg_phone_rate_pct: avgPhoneRatePct,
    phone_free_sessions: phoneFreeSessions,
    phone_free_session_rate: phoneSessions.length > 0
      ? Number(((phoneFreeSessions / phoneSessions.length) * 100).toFixed(1))
      : 0.0,
    hourly,
    by_subject: bySubject,
    trend,
  };
}

export function computeWebAnalytics(sessions = [], rangeStr = '30d', subjectId = null, tz = 'Asia/Dhaka') {
  const { start, end } = parseDateRange(rangeStr, tz);
  const currentSessions = filterSessions(sessions, start, end, subjectId);
  const webSessions = currentSessions.filter((s) => s.web_tracking_active_seconds !== null && s.web_tracking_active_seconds !== undefined);

  const hasData = webSessions.length > 0;
  const totalTrackingSeconds = webSessions.reduce((acc, s) => acc + (s.web_tracking_active_seconds || 0), 0);
  const totalStudySeconds = webSessions.reduce((acc, s) => acc + (s.web_study_seconds || 0), 0);
  const totalOfftaskSeconds = webSessions.reduce((acc, s) => acc + (s.web_offtask_seconds || 0), 0);
  const totalMixedSeconds = webSessions.reduce((acc, s) => acc + (s.web_mixed_seconds || 0), 0);
  const totalNeutralSeconds = webSessions.reduce((acc, s) => acc + (s.web_neutral_seconds || 0), 0);
  const totalOutsideSeconds = webSessions.reduce((acc, s) => acc + (s.web_outside_seconds || 0), 0);
  const totalHiddenSeconds = webSessions.reduce((acc, s) => acc + (s.web_hidden_distraction_seconds || 0), 0);
  const totalAllowedSeconds = webSessions.reduce((acc, s) => acc + (s.web_allowed_seconds || 0), 0);
  const totalSwitches = webSessions.reduce((acc, s) => acc + (s.web_tab_switches || 0), 0);
  const totalEpisodes = webSessions.reduce((acc, s) => acc + (s.web_offtask_episodes || 0), 0);
  const totalNudgesShown = webSessions.reduce((acc, s) => acc + (s.web_nudges_shown || 0), 0);
  const totalNudgesDismissed = webSessions.reduce((acc, s) => acc + (s.web_nudges_dismissed || 0), 0);

  const totalStudyAll = webSessions.reduce((acc, s) => acc + (s.duration_seconds || 0), 0);
  const offtaskSharePct = totalStudyAll > 0 ? Number(((totalOfftaskSeconds / totalStudyAll) * 100).toFixed(1)) : 0.0;
  const hiddenDistractionSharePct = totalStudyAll > 0 ? Number(((totalHiddenSeconds / totalStudyAll) * 100).toFixed(1)) : 0.0;
  const tabSwitchesPerHour = totalStudyAll > 0 ? Number(((totalSwitches / (totalStudyAll / 3600)).toFixed(1))) : 0.0;

  const cleanBrowserSessions = webSessions.filter((s) => (s.web_tracking_active_seconds || 0) > 0 && (s.web_offtask_seconds || 0) === 0).length;
  const cleanBrowserRate = webSessions.length > 0 ? Number(((cleanBrowserSessions / webSessions.length) * 100).toFixed(1)) : 0.0;

  const hourly = Array.from({ length: 24 }, (_, h) => ({ hour: h, offtask_seconds: 0, sessions: 0 }));
  const subjectMap = {};

  for (const s of webSessions) {
    const subId = s.subject_id || (s.subject ? s.subject.id : 0) || 0;
    const subName = s.subject_name || (s.subject ? s.subject.name : 'Unassigned') || 'Unassigned';
    if (!subjectMap[subId]) {
      subjectMap[subId] = { subject_id: subId, subject_name: subName, offtask_seconds: 0, study_seconds: 0 };
    }
    subjectMap[subId].offtask_seconds += s.web_offtask_seconds || 0;
    subjectMap[subId].study_seconds += s.duration_seconds || 0;

    const startH = new Date(s.started_at).getHours();
    hourly[startH].offtask_seconds += s.web_offtask_seconds || 0;
    hourly[startH].sessions += 1;
  }

  const bySubject = Object.values(subjectMap).map((sm) => ({
    subject_id: sm.subject_id,
    subject_name: sm.subject_name,
    offtask_rate_pct: sm.study_seconds > 0 ? Number(((sm.offtask_seconds / sm.study_seconds) * 100).toFixed(1)) : 0.0,
    offtask_seconds: sm.offtask_seconds,
  })).sort((a, b) => b.offtask_rate_pct - a.offtask_rate_pct);

  const dailyMap = {};
  for (const s of webSessions) {
    const dStr = getLocalDate(s.started_at, tz);
    if (!dailyMap[dStr]) dailyMap[dStr] = { offtask_seconds: 0, study_seconds: 0, hidden_seconds: 0 };
    dailyMap[dStr].offtask_seconds += s.web_offtask_seconds || 0;
    dailyMap[dStr].study_seconds += s.duration_seconds || 0;
    dailyMap[dStr].hidden_seconds += s.web_hidden_distraction_seconds || 0;
  }

  const trend = Object.keys(dailyMap).sort().map((d) => {
    const sSec = dailyMap[d].study_seconds;
    const offSec = dailyMap[d].offtask_seconds;
    const hidSec = dailyMap[d].hidden_seconds;
    return {
      date: d,
      offtask_rate_pct: sSec > 0 ? Number(((offSec / sSec) * 100).toFixed(1)) : 0.0,
      offtask_minutes: Number((offSec / 60).toFixed(1)),
      hidden_distraction_minutes: Number((hidSec / 60).toFixed(1)),
    };
  });

  return {
    has_data: hasData,
    approximate: false,
    web_sessions_count: webSessions.length,
    sessions_without_web_data: currentSessions.length - webSessions.length,
    total_tracking_seconds: totalTrackingSeconds,
    total_study_seconds: totalStudySeconds,
    total_offtask_seconds: totalOfftaskSeconds,
    total_mixed_seconds: totalMixedSeconds,
    total_neutral_seconds: totalNeutralSeconds,
    total_outside_seconds: totalOutsideSeconds,
    total_hidden_distraction_seconds: totalHiddenSeconds,
    total_allowed_seconds: totalAllowedSeconds,
    total_tab_switches: totalSwitches,
    total_offtask_episodes: totalEpisodes,
    total_nudges_shown: totalNudgesShown,
    total_nudges_dismissed: totalNudgesDismissed,
    offtask_share_pct: offtaskSharePct,
    hidden_distraction_share_pct: hiddenDistractionSharePct,
    tab_switches_per_hour: tabSwitchesPerHour,
    clean_browser_sessions: cleanBrowserSessions,
    clean_browser_rate: cleanBrowserRate,
    categories: {
      study_seconds: totalStudySeconds,
      mixed_seconds: totalMixedSeconds,
      offtask_seconds: totalOfftaskSeconds,
      neutral_seconds: totalNeutralSeconds,
      outside_seconds: totalOutsideSeconds,
      allowed_seconds: totalAllowedSeconds,
    },
    hourly,
    by_subject: bySubject,
    trend,
  };
}
