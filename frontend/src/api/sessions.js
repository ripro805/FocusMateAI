/**
 * FocusMate AI - Study Sessions API
 * Recording, synchronization, listing, today's summary, and CSV export.
 */

import { apiFetch, API_BASE_URL, getAccessToken } from './client.js';

export async function createSession(sessionPayload) {
  return await apiFetch('/api/v1/sessions/', {
    method: 'POST',
    body: sessionPayload,
  });
}

export async function bulkCreateSessions(sessions) {
  return await apiFetch('/api/v1/sessions/bulk/', {
    method: 'POST',
    body: { sessions },
  });
}

export async function listSessions(params = {}) {
  const query = new URLSearchParams();
  if (params.subject) query.append('subject', params.subject);
  if (params.from_date) query.append('from_date', params.from_date);
  if (params.to_date) query.append('to_date', params.to_date);
  if (params.device_type) query.append('device_type', params.device_type);
  if (params.search) query.append('search', params.search);
  if (params.page) query.append('page', params.page);

  const qs = query.toString();
  const endpoint = qs ? `/api/v1/sessions/?${qs}` : '/api/v1/sessions/';
  return await apiFetch(endpoint);
}

export async function getSession(id) {
  return await apiFetch(`/api/v1/sessions/${id}/`);
}

export async function updateSession(id, { subject, notes }) {
  const body = {};
  if (subject !== undefined) body.subject = subject;
  if (notes !== undefined) body.notes = notes;

  return await apiFetch(`/api/v1/sessions/${id}/`, {
    method: 'PATCH',
    body,
  });
}

export async function deleteSession(id) {
  return await apiFetch(`/api/v1/sessions/${id}/`, {
    method: 'DELETE',
  });
}

export async function getTodaySummary() {
  return await apiFetch('/api/v1/sessions/today/');
}

export function getExportCsvUrl() {
  return `${API_BASE_URL}/api/v1/sessions/export.csv`;
}

/**
 * Downloads the user's sessions as a CSV file using authenticated fetch.
 */
export async function downloadSessionsCSV() {
  const csvText = await apiFetch('/api/v1/sessions/export.csv', {
    method: 'GET',
    headers: {
      'Accept': 'text/csv',
    },
  });

  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `focusmate_sessions_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
