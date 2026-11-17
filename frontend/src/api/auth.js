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
    method: 'DELETE',
    body: { current_password: password },
  });
  clearAccessToken();
  return res;
}

export async function verifyEmail({ uid, token }) {
  return await apiFetch('/api/v1/auth/verify-email/', {
    method: 'POST',
    body: { uid, token },
    skipAuth: true,
  });
}

export async function resendVerification(email = null) {
  return await apiFetch('/api/v1/auth/resend-verification/', {
    method: 'POST',
    body: email ? { email } : {},
    skipAuth: !email,
  });
}

export async function requestPasswordReset(email) {
  return await apiFetch('/api/v1/auth/password-reset/', {
    method: 'POST',
    body: { email },
    skipAuth: true,
  });
}

export async function confirmPasswordReset({ uid, token, newPassword }) {
  return await apiFetch('/api/v1/auth/password-reset-confirm/', {
    method: 'POST',
    body: { uid, token, new_password: newPassword },
    skipAuth: true,
  });
}

export async function getDeviceSessions() {
  return await apiFetch('/api/v1/auth/sessions/');
}

export async function revokeDeviceSession(sessionId) {
  return await apiFetch(`/api/v1/auth/sessions/${sessionId}/`, {
    method: 'DELETE',
  });
}

export async function logoutAllDevices() {
  try {
    return await apiFetch('/api/v1/auth/logout-all/', {
      method: 'POST',
    });
  } finally {
    clearAccessToken();
  }
}

export async function getRemoteConfig() {
  return await apiFetch('/api/v1/config/', {
    skipAuth: true,
  });
}

export async function reportClientError(errorPayload) {
  try {
    return await apiFetch('/api/v1/client-errors/', {
      method: 'POST',
      body: errorPayload,
      skipAuth: true,
    });
  } catch {
    // Fail silently so error reporting never cascades into more errors
  }
}

export async function submitFeedback(feedbackPayload) {
  return await apiFetch('/api/v1/feedback/', {
    method: 'POST',
    body: feedbackPayload,
  });
}

export async function submitDetectionFeedback(detectionData) {
  return await apiFetch('/api/v1/feedback/detection/', {
    method: 'POST',
    body: detectionData,
  });
}
