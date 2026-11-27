/**
 * FocusMate AI - Module 17 Multi-Profile API Client
 */

import { apiFetch } from './client.js';

export async function listStudentProfiles() {
  return apiFetch('/api/v1/profiles/');
}

export async function createStudentProfile(data) {
  return apiFetch('/api/v1/profiles/', {
    method: 'POST',
    body: data,
  });
}

export async function updateStudentProfile(profileId, data) {
  return apiFetch(`/api/v1/profiles/${profileId}/`, {
    method: 'PATCH',
    body: data,
  });
}

export async function deleteStudentProfile(profileId) {
  return apiFetch(`/api/v1/profiles/${profileId}/`, {
    method: 'DELETE',
  });
}

export async function activateStudentProfile(profileId) {
  return apiFetch(`/api/v1/profiles/${profileId}/activate/`, {
    method: 'POST',
  });
}

export async function getStudentProfileSummary(profileId) {
  return apiFetch(`/api/v1/profiles/${profileId}/summary/`);
}
