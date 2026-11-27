/**
 * FocusMate AI - API Client
 * Robust fetch wrapper with in-memory access token storage, automatic 401 refresh rotation,
 * credentials handling for HttpOnly cookies, and structured error extraction.
 */

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

let currentAccessToken = null;
let currentActiveProfileId = null;
let refreshPromise = null;
const authListeners = new Set();

export function setActiveProfileHeaderId(profileId) {
  currentActiveProfileId = profileId || null;
}

export function getActiveProfileHeaderId() {
  return currentActiveProfileId;
}

/**
 * Custom API Error class with structured error info.
 */
export class ApiError extends Error {
  constructor(message, status = 0, code = 'unknown_error', fields = {}, raw = null) {
    super(message || 'An error occurred with the request.');
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields || {};
    this.raw = raw;
  }
}

/**
 * Access token helpers (in-memory only).
 */
export function getAccessToken() {
  return currentAccessToken;
}

export function setAccessToken(token) {
  currentAccessToken = token || null;
}

export function clearAccessToken() {
  currentAccessToken = null;
}

/**
 * Register auth lifecycle listeners (e.g., token refreshed, forced logout).
 * @param {(event: 'TOKEN_REFRESHED' | 'LOGOUT', payload?: any) => void} listener
 * @returns {() => void} unsubscribe function
 */
export function subscribeAuth(listener) {
  authListeners.add(listener);
  return () => authListeners.delete(listener);
}

function notifyAuth(event, payload) {
  authListeners.forEach((fn) => {
    try {
      fn(event, payload);
    } catch (e) {
      console.error('[Auth Listener Error]', e);
    }
  });
}

/**
 * Refresh access token using the HttpOnly cookie.
 * Dedupes simultaneous refresh calls to a single network request.
 */
export async function refreshAccessToken() {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/auth/refresh/`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'X-FocusMate-Client': 'web',
        },
        credentials: 'include', // sends refresh_token cookie
      });

      if (!res.ok) {
        clearAccessToken();
        notifyAuth('LOGOUT');
        throw new ApiError('Session expired. Please sign in again.', res.status, 'token_expired');
      }

      const data = await res.json();
      if (data && data.access) {
        setAccessToken(data.access);
        notifyAuth('TOKEN_REFRESHED', data.access);
        return data.access;
      } else {
        clearAccessToken();
        notifyAuth('LOGOUT');
        throw new ApiError('Invalid refresh response', 401, 'token_invalid');
      }
    } catch (err) {
      clearAccessToken();
      notifyAuth('LOGOUT');
      throw err;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

/**
 * Core API request wrapper.
 * Handles baseURL, authorization headers, HttpOnly credentials, 401 retry, and response parsing.
 *
 * @param {string} endpoint - API path (e.g. '/api/v1/sessions/')
 * @param {RequestInit & { skipAuth?: boolean, retryOn401?: boolean }} options
 * @returns {Promise<any>}
 */
export async function apiFetch(endpoint, options = {}) {
  const { skipAuth = false, retryOn401 = true, ...fetchOptions } = options;

  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;

  const headers = new Headers(fetchOptions.headers || {});
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }
  if (!headers.has('X-FocusMate-Client')) {
    headers.set('X-FocusMate-Client', 'web');
  }

  // Attach in-memory access token if present
  if (!skipAuth && currentAccessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${currentAccessToken}`);
  }

  // Set json content type if body is plain object / string (and not FormData)
  if (fetchOptions.body && !(fetchOptions.body instanceof FormData) && !(fetchOptions.body instanceof Blob)) {
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (typeof fetchOptions.body !== 'string') {
      fetchOptions.body = JSON.stringify(fetchOptions.body);
    }
  }

  // Always include credentials for cookies (cross-origin / same-origin)
  if (currentActiveProfileId && !headers.has('X-FocusMate-Profile-Id')) {
    headers.set('X-FocusMate-Profile-Id', currentActiveProfileId);
  }
  fetchOptions.credentials = 'include';
  fetchOptions.headers = headers;

  let response;
  try {
    response = await fetch(url, fetchOptions);
  } catch (err) {
    throw new ApiError(
      err.name === 'AbortError' ? 'Request timed out' : 'Network error. Please check your internet connection.',
      0,
      'network_error',
      {},
      err
    );
  }

  // Automatic 401 retry with token refresh
  const isAuthEndpoint =
    url.includes('/auth/login/') ||
    url.includes('/auth/register/') ||
    url.includes('/auth/refresh/');

  if (response.status === 401 && retryOn401 && !isAuthEndpoint) {
    try {
      const newAccessToken = await refreshAccessToken();
      if (newAccessToken) {
        // Retry original request once with fresh access token
        headers.set('Authorization', `Bearer ${newAccessToken}`);
        const retryOptions = {
          ...fetchOptions,
          headers,
          retryOn401: false, // prevent loop
        };
        response = await fetch(url, retryOptions);
      }
    } catch (refreshErr) {
      // Refresh failed; throw the initial or refresh error
      throw refreshErr instanceof ApiError
        ? refreshErr
        : new ApiError('Authentication failed. Please sign in.', 401, 'unauthorized');
    }
  }

  // Parse response
  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  } else if (contentType.includes('text/csv') || contentType.includes('text/plain')) {
    data = await response.text();
  }

  if (!response.ok) {
    let message = 'An error occurred.';
    let code = 'error';
    let fields = {};

    if (data && data.error) {
      code = data.error.code || code;
      message = data.error.message || message;
      fields = data.error.fields || {};
    } else if (data && data.detail) {
      message = data.detail;
      code = 'detail_error';
    } else if (typeof data === 'string') {
      message = data;
    }

    throw new ApiError(message, response.status, code, fields, data);
  }

  return data;
}

/**
 * Health check endpoint call: GET /api/health/
 */
export async function checkBackendHealth() {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 4000);

  try {
    const data = await apiFetch('/api/health/', {
      method: 'GET',
      signal: controller.signal,
      skipAuth: true,
      retryOn401: false,
    });
    clearTimeout(timeoutId);
    return { ok: true, data };
  } catch (err) {
    clearTimeout(timeoutId);
    return {
      ok: false,
      error: err.message || 'Health check failed',
    };
  }
}
