/**
 * FocusMate AI - Module 14 Smart Scheduling & Calendar Integration API
 */

import { apiFetch, API_BASE_URL } from './client.js';

export async function getScheduledBlocks(params = {}) {
  const query = new URLSearchParams();
  if (params.from) query.append('from', params.from);
  if (params.to) query.append('to', params.to);
  const qs = query.toString();
  return apiFetch(qs ? `/api/v1/scheduling/blocks/?${qs}` : '/api/v1/scheduling/blocks/');
}

export async function createScheduledBlock(data) {
  return apiFetch('/api/v1/scheduling/blocks/', {
    method: 'POST',
    body: data,
  });
}

export async function updateScheduledBlock(blockId, data) {
  return apiFetch(`/api/v1/scheduling/blocks/${blockId}/`, {
    method: 'PATCH',
    body: data,
  });
}

export async function deleteScheduledBlock(blockId) {
  return apiFetch(`/api/v1/scheduling/blocks/${blockId}/`, {
    method: 'DELETE',
  });
}

export async function generateSmartSchedule(options = {}) {
  return apiFetch('/api/v1/scheduling/generate/', {
    method: 'POST',
    body: options,
  });
}

export async function approveScheduleBlocks(blockIds) {
  return apiFetch('/api/v1/scheduling/approve/', {
    method: 'POST',
    body: { block_ids: blockIds },
  });
}

export async function importWeeklyPlanToSchedule(reportId = null) {
  return apiFetch('/api/v1/scheduling/from-weekly-plan/', {
    method: 'POST',
    body: reportId ? { report_id: reportId } : {},
  });
}

export async function downloadScheduleICS() {
  const icsText = await apiFetch('/api/v1/scheduling/export.ics', {
    method: 'GET',
    headers: { Accept: 'text/calendar' },
  });
  const blob = new Blob([icsText], { type: 'text/calendar;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `focusmate_schedule_${new Date().toISOString().slice(0, 10)}.ics`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function importScheduleICS(icsContent) {
  return apiFetch('/api/v1/scheduling/import-ics/', {
    method: 'POST',
    body: { ics_content: icsContent },
  });
}

export async function getCalendarConnections() {
  return apiFetch('/api/v1/calendar/connections/');
}

export async function getCalendarAuthUrl(providerName, redirectUri) {
  const qs = redirectUri ? `?redirect_uri=${encodeURIComponent(redirectUri)}` : '';
  return apiFetch(`/api/v1/calendar/oauth/${providerName}/authorize/${qs}`);
}

export async function completeCalendarOAuthCallback(providerName, code, state) {
  return apiFetch(
    `/api/v1/calendar/oauth/${providerName}/callback/?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`
  );
}

export async function disconnectCalendar(providerName) {
  return apiFetch(`/api/v1/calendar/connections/${providerName}/disconnect/`, {
    method: 'POST',
  });
}

export async function syncCalendar(providerName) {
  return apiFetch(`/api/v1/calendar/connections/${providerName}/sync/`, {
    method: 'POST',
  });
}
