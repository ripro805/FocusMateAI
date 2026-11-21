/**
 * FocusMate AI - Analytics API Client
 * REST calls for dashboard analytics, breakdowns, and weekly reports.
 */
import { apiFetch } from './client.js';

export async function getOverview(range = '30d', subject = null) {
  const query = new URLSearchParams({ range });
  if (subject !== null && subject !== undefined) query.append('subject', subject);
  return await apiFetch(`/api/v1/analytics/overview/?${query.toString()}`);
}

export async function getDaily(range = '30d', subject = null) {
  const query = new URLSearchParams({ range });
  if (subject !== null && subject !== undefined) query.append('subject', subject);
  return await apiFetch(`/api/v1/analytics/daily/?${query.toString()}`);
}

export async function getStateSplit(range = '30d', subject = null) {
  const query = new URLSearchParams({ range });
  if (subject !== null && subject !== undefined) query.append('subject', subject);
  return await apiFetch(`/api/v1/analytics/state-split/?${query.toString()}`);
}

export async function getHourly(range = '30d', subject = null) {
  const query = new URLSearchParams({ range });
  if (subject !== null && subject !== undefined) query.append('subject', subject);
  return await apiFetch(`/api/v1/analytics/hourly/?${query.toString()}`);
}

export async function getWeekdayHour(range = '30d', subject = null) {
  const query = new URLSearchParams({ range });
  if (subject !== null && subject !== undefined) query.append('subject', subject);
  return await apiFetch(`/api/v1/analytics/weekday-hour/?${query.toString()}`);
}

export async function getHeatmap() {
  return await apiFetch('/api/v1/analytics/heatmap/');
}

export async function getSubjects(range = '30d') {
  const query = new URLSearchParams({ range });
  return await apiFetch(`/api/v1/analytics/subjects/?${query.toString()}`);
}

export async function getDurationBuckets(range = '30d', subject = null) {
  const query = new URLSearchParams({ range });
  if (subject !== null && subject !== undefined) query.append('subject', subject);
  return await apiFetch(`/api/v1/analytics/duration-buckets/?${query.toString()}`);
}

export async function getSessionTimeline(sessionId) {
  return await apiFetch(`/api/v1/analytics/session/${sessionId}/timeline/`);
}

export async function getInsights(range = '30d', subject = null) {
  const query = new URLSearchParams({ range });
  if (subject !== null && subject !== undefined) query.append('subject', subject);
  return await apiFetch(`/api/v1/analytics/insights/?${query.toString()}`);
}

export async function getWeeklyReport(week = null) {
  const query = new URLSearchParams();
  if (week) query.append('week', week);
  const qs = query.toString();
  return await apiFetch(qs ? `/api/v1/analytics/weekly-report/?${qs}` : '/api/v1/analytics/weekly-report/');
}

export async function getPhoneAnalytics(range = '30d', subject = null) {
  const query = new URLSearchParams({ range });
  if (subject !== null && subject !== undefined) query.append('subject', subject);
  return await apiFetch(`/api/v1/analytics/phone/?${query.toString()}`);
}

export async function getWebAnalytics(range = '30d', subject = null) {
  const query = new URLSearchParams({ range });
  if (subject !== null && subject !== undefined) query.append('subject', subject);
  return await apiFetch(`/api/v1/analytics/web/?${query.toString()}`);
}
