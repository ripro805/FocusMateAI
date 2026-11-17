/**
 * FocusMate AI - Client-Side Pure Predictors
 * 100% mathematical parity with backend coach/predictors.py.
 * Operates on 10-second timeline strings ("F", "D", "Z", "R", "A").
 */

/**
 * Calculates fatigue onset minute from a single session's 10-second timeline string.
 * @param {string} timeline
 * @returns {number|null} onset minute float or null
 */
export function analyzeSessionFatigueOnset(timeline) {
  if (!timeline || typeof timeline !== 'string') return null;

  const totalBuckets = timeline.length;
  // Requires at least 30 minutes of data (180 10s buckets)
  if (totalBuckets < 180) return null;

  const windowSize = 30; // 5-minute window = 30 10s buckets
  const focusRates = [];

  for (let i = 0; i <= totalBuckets - windowSize; i++) {
    const windowSlice = timeline.slice(i, i + windowSize);
    let focusedCount = 0;
    for (let c = 0; c < windowSlice.length; c++) {
      const char = windowSlice[c];
      if (char === 'F' || char === 'R') focusedCount++;
    }
    focusRates.push((focusedCount / windowSize) * 100);
  }

  if (focusRates.length < 2) return null;

  // Baseline focus is the average of the first 10-15 minutes (or first 60 available window positions)
  const baselineCount = Math.min(60, Math.floor(focusRates.length / 2));
  const baselineFocus = focusRates.slice(0, baselineCount).reduce((a, b) => a + b, 0) / baselineCount;

  // Search for the first persistent drop >= 15 points below baseline sustained for at least 3 minutes
  const dropThreshold = 15.0;
  const sustainSteps = 18; // 3 minutes = 18 steps (10s each)

  for (let i = baselineCount; i <= focusRates.length - sustainSteps; i++) {
    const isSustainedDrop = focusRates
      .slice(i, i + sustainSteps)
      .every((rate) => baselineFocus - rate >= dropThreshold);

    if (isSustainedDrop) {
      const onsetBucket = i + windowSize;
      const onsetMinute = Math.round(((onsetBucket * 10) / 60) * 10) / 10;
      return onsetMinute;
    }
  }

  return null;
}

/**
 * Suggests optimal Pomodoro focus block duration clamped between 15 and 50 minutes,
 * rounded to the nearest 5-minute increment.
 * @param {number|null} fatigueOnsetMinute
 * @returns {number} block duration in minutes (default 25)
 */
export function suggestAdaptivePomodoro(fatigueOnsetMinute) {
  if (fatigueOnsetMinute === null || fatigueOnsetMinute === undefined) {
    return 25;
  }

  // Suggest a block ending 3-5 minutes before expected fatigue onset
  const target = Math.max(15, fatigueOnsetMinute - 3);
  const rounded = Math.round(target / 5) * 5;
  return Math.min(50, Math.max(15, rounded));
}

/**
 * Suggests the minute in an active session when a student should receive a gentle break nudge.
 * @param {number|null} fatigueOnsetMinute
 * @returns {number} minute (12 to 47)
 */
export function getBreakNudgeMinute(fatigueOnsetMinute) {
  if (fatigueOnsetMinute === null || fatigueOnsetMinute === undefined) {
    return 22; // Default 22 minutes for standard 25m Pomodoro
  }
  const nudge = Math.round(fatigueOnsetMinute - 3);
  return Math.min(47, Math.max(12, nudge));
}
