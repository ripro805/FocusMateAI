/**
 * FocusMate AI - Module 13 Smart Task Planner API Client
 */

import { apiFetch } from './client.js';

export async function listTasks(params = {}) {
  const query = new URLSearchParams();
  if (params.subject) query.append('subject', params.subject);
  if (params.priority) query.append('priority', params.priority);
  if (params.status) query.append('status', params.status);
  if (params.category) query.append('category', params.category);
  if (params.due_date) query.append('due_date', params.due_date);
  if (params.bucket) query.append('bucket', params.bucket);
  if (params.search) query.append('search', params.search);
  if (params.sort) query.append('sort', params.sort);

  const qs = query.toString();
  return apiFetch(qs ? `/api/v1/tasks/?${qs}` : '/api/v1/tasks/');
}

export async function createTask(data) {
  return apiFetch('/api/v1/tasks/', {
    method: 'POST',
    body: data,
  });
}

export async function getTask(taskId) {
  return apiFetch(`/api/v1/tasks/${taskId}/`);
}

export async function updateTask(taskId, data) {
  return apiFetch(`/api/v1/tasks/${taskId}/`, {
    method: 'PATCH',
    body: data,
  });
}

export async function deleteTask(taskId) {
  return apiFetch(`/api/v1/tasks/${taskId}/`, {
    method: 'DELETE',
  });
}

export async function createSubtask(taskId, data) {
  return apiFetch(`/api/v1/tasks/${taskId}/subtasks/`, {
    method: 'POST',
    body: data,
  });
}

export async function updateSubtask(taskId, subtaskId, data) {
  return apiFetch(`/api/v1/tasks/${taskId}/subtasks/${subtaskId}/`, {
    method: 'PATCH',
    body: data,
  });
}

export async function deleteSubtask(taskId, subtaskId) {
  return apiFetch(`/api/v1/tasks/${taskId}/subtasks/${subtaskId}/`, {
    method: 'DELETE',
  });
}

export async function createChecklistItem(taskId, data) {
  return apiFetch(`/api/v1/tasks/${taskId}/checklist/`, {
    method: 'POST',
    body: data,
  });
}

export async function updateChecklistItem(taskId, itemId, data) {
  return apiFetch(`/api/v1/tasks/${taskId}/checklist/${itemId}/`, {
    method: 'PATCH',
    body: data,
  });
}

export async function deleteChecklistItem(taskId, itemId) {
  return apiFetch(`/api/v1/tasks/${taskId}/checklist/${itemId}/`, {
    method: 'DELETE',
  });
}

export async function getTaskReminders() {
  return apiFetch('/api/v1/tasks/reminders/');
}

export async function getCoachTaskRecommendations() {
  return apiFetch('/api/v1/coach/task-recommendations/');
}
