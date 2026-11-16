/**
 * FocusMate AI - Authentication API
 * Endpoints for register, login, refresh, logout, profile, settings, calibration, export, delete.
 */

import { apiFetch, setAccessToken, clearAccessToken } from './client.js';

export async function register({ email, password, displayName = '', language = 'bn', timezone = 'Asia/Dhaka' }) {
  const payload = {
    email,
    password,
    display_name: displayName,
    language,
    timezone,
  };

  const data = await apiFetch('/api/v1/auth/register/', {
    method: 'POST',
    body: payload,
    skipAuth: true,
  });

  if (data && data.access) {
    setAccessToken(data.access);
  }

  return data;
}

export async function login({ email, password }) {
  const data = await apiFetch('/api/v1/auth/login/', {
    method: 'POST',
    body: { email, password },
    skipAuth: true,
  });

  if (data && data.access) {
    setAccessToken(data.access);
  }

  return data;
}

export async function logout() {
  try {
    await apiFetch('/api/v1/auth/logout/', {
      method: 'POST',
      skipAuth: true,
      retryOn401: false,
    });
  } finally {
    clearAccessToken();
  }
}

export async function getMe() {
  return await apiFetch('/api/v1/me/');
}

export async function updateProfile(data) {
  return await apiFetch('/api/v1/me/', {
    method: 'PATCH',
    body: data,
  });
}

export async function getSettings() {
  return await apiFetch('/api/v1/me/settings/');
}

export async function updateSettings(settings) {
  return await apiFetch('/api/v1/me/settings/', {
    method: 'PATCH',
    body: { settings },
  });
}

export async function getCalibration() {
  return await apiFetch('/api/v1/me/calibration/');
}

export async function updateCalibration(data, version = 1) {
  return await apiFetch('/api/v1/me/calibration/', {
    method: 'PUT',
    body: { data, version },
  });
}

export async function changePassword({ oldPassword, newPassword }) {
  return await apiFetch('/api/v1/me/change-password/', {
    method: 'POST',
    body: {
      old_password: oldPassword,
      new_password: newPassword,
    },
  });
}

export async function exportData() {
  return await apiFetch('/api/v1/me/export/');
}

export async function deleteAccount({ password, confirmation }) {
  const res = await apiFetch('/api/v1/me/delete/', {
    method: 'POST',
    body: { password, confirmation },
  });
  clearAccessToken();
  return res;
}
