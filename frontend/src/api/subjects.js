/**
 * FocusMate AI - Subjects API
 * CRUD operations for academic study subjects.
 */

import { apiFetch } from './client.js';

export async function listSubjects() {
  return await apiFetch('/api/v1/subjects/');
}

export async function createSubject({ name, color = '#3B82F6' }) {
  return await apiFetch('/api/v1/subjects/', {
    method: 'POST',
    body: { name, color },
  });
}

export async function updateSubject(id, updates) {
  return await apiFetch(`/api/v1/subjects/${id}/`, {
    method: 'PATCH',
    body: updates,
  });
}

export async function deleteSubject(id) {
  return await apiFetch(`/api/v1/subjects/${id}/`, {
    method: 'DELETE',
  });
}
