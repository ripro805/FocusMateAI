/**
 * FocusMate AI - Timezone & Date Utilities
 * Zero external libraries: uses native Intl.DateTimeFormat for timezone-aware local day/hour resolution.
 */

export function getDefaultTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Dhaka';
  } catch {
    return 'Asia/Dhaka';
  }
}

/**
 * Returns a parts dictionary for a date in the given timezone:
 * { year, month, day, hour, minute, second, weekday }
 */
export function getLocalParts(dateInput, tz = 'Asia/Dhaka') {
  const d = typeof dateInput === 'number' || typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    weekday: 'short',
  });

  const parts = {};
  for (const part of formatter.formatToParts(d)) {
    if (part.type !== 'literal') {
      parts[part.type] = part.value;
    }
  }

  // Map weekday to 0=Mon..6=Sun
  const weekdayMap = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
  const weekday = weekdayMap[parts.weekday] ?? 0;
  const hour = parseInt(parts.hour, 10) % 24;
  const year = parseInt(parts.year, 10);
  const month = parseInt(parts.month, 10);
  const day = parseInt(parts.day, 10);

  const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  return {
    year,
    month,
    day,
    hour,
    minute: parseInt(parts.minute, 10),
    second: parseInt(parts.second, 10),
    weekday,
    dateStr,
  };
}

export function getLocalDate(dateInput, tz = 'Asia/Dhaka') {
  return getLocalParts(dateInput, tz).dateStr;
}

export function getLocalHour(dateInput, tz = 'Asia/Dhaka') {
  return getLocalParts(dateInput, tz).hour;
}

export function getLocalWeekday(dateInput, tz = 'Asia/Dhaka') {
  return getLocalParts(dateInput, tz).weekday;
}

/**
 * Parses range parameters ('7d', '30d', '90d', '365d', 'all')
 * into local date strings (YYYY-MM-DD).
 */
export function parseDateRange(rangeStr, tz = 'Asia/Dhaka', refDate = new Date()) {
  const todayParts = getLocalParts(refDate, tz);
  const todayDateStr = todayParts.dateStr;

  const rangeMap = {
    '7d': 7,
    '30d': 30,
    '90d': 90,
    '365d': 365,
  };

  if (rangeMap[rangeStr]) {
    const days = rangeMap[rangeStr];
    // Start date is (days - 1) days ago
    const startMs = refDate.getTime() - (days - 1) * 86400000;
    const startDateStr = getLocalDate(startMs, tz);

    // Previous period
    const prevEndMs = startMs - 86400000;
    const prevStartMs = prevEndMs - (days - 1) * 86400000;
    const prevStartDateStr = getLocalDate(prevStartMs, tz);
    const prevEndDateStr = getLocalDate(prevEndMs, tz);

    return {
      startDateStr,
      endDateStr: todayDateStr,
      prevStartDateStr,
      prevEndDateStr,
      daysCount: days,
    };
  }

  return {
    startDateStr: null,
    endDateStr: todayDateStr,
    prevStartDateStr: null,
    prevEndDateStr: null,
    daysCount: null,
  };
}

/**
 * Computes ISO week dates (Monday to Sunday) for 'YYYY-Www' or defaults to last complete ISO week.
 */
export function getIsoWeekBoundaries(weekStr = null, tz = 'Asia/Dhaka', refDate = new Date()) {
  if (weekStr && /^\d{4}-W\d{2}$/.test(weekStr)) {
    const [yearStr, weekNumStr] = weekStr.split('-W');
    const year = parseInt(yearStr, 10);
    const weekNum = parseInt(weekNumStr, 10);

    // Jan 4th is always in week 1
    const jan4 = new Date(Date.UTC(year, 0, 4));
    const jan4Day = (jan4.getUTCDay() + 6) % 7; // Mon=0..Sun=6
    const monWeek1 = new Date(jan4.getTime() - jan4Day * 86400000);
    const monTarget = new Date(monWeek1.getTime() + (weekNum - 1) * 7 * 86400000);
    const sunTarget = new Date(monTarget.getTime() + 6 * 86400000);

    return {
      week: weekStr,
      startDateStr: monTarget.toISOString().slice(0, 10),
      endDateStr: sunTarget.toISOString().slice(0, 10),
    };
  }

  // Default: last complete ISO week
  const parts = getLocalParts(refDate, tz);
  const nowMs = refDate.getTime();
  const currentWeekday = parts.weekday; // Mon=0..Sun=6

  // Monday of current week
  const currentMondayMs = nowMs - currentWeekday * 86400000;
  // Monday of last week
  const lastMondayMs = currentMondayMs - 7 * 86400000;
  const lastSundayMs = lastMondayMs + 6 * 86400000;

  const startStr = getLocalDate(lastMondayMs, tz);
  const endStr = getLocalDate(lastSundayMs, tz);

  // Compute ISO week number
  const d = new Date(lastMondayMs);
  d.setDate(d.getDate() + 3); // Thu in week
  const weekYear = d.getFullYear();
  const firstThu = new Date(weekYear, 0, 4);
  firstThu.setDate(firstThu.getDate() + (3 - ((firstThu.getDay() + 6) % 7)));
  const weekNum = 1 + Math.round((d.getTime() - firstThu.getTime()) / 604800000);

  const formattedWeek = `${weekYear}-W${String(weekNum).padStart(2, '0')}`;

  return {
    week: formattedWeek,
    startDateStr: startStr,
    endDateStr: endStr,
  };
}
