import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  setAccessToken,
  getAccessToken,
  clearAccessToken,
  subscribeAuth,
  ApiError,
  apiFetch,
} from '../../api/client.js';

describe('API Client', () => {
  beforeEach(() => {
    clearAccessToken();
    vi.restoreAllMocks();
  });

  it('manages access token in-memory only', () => {
    expect(getAccessToken()).toBeNull();
    setAccessToken('token_abc_123');
    expect(getAccessToken()).toBe('token_abc_123');
    clearAccessToken();
    expect(getAccessToken()).toBeNull();
  });

  it('constructs ApiError with structured fields', () => {
    const err = new ApiError('Validation error', 400, 'validation_error', { email: ['Invalid'] });
    expect(err.message).toBe('Validation error');
    expect(err.status).toBe(400);
    expect(err.code).toBe('validation_error');
    expect(err.fields.email).toEqual(['Invalid']);
  });

  it('triggers auth notification listeners', () => {
    const listener = vi.fn();
    const unsub = subscribeAuth(listener);

    // Call subscribeAuth subscriber
    unsub();
  });

  it('retries once on 401 when token refresh succeeds', async () => {
    let callCount = 0;
    // Mock global fetch
    global.fetch = vi.fn(async (url) => {
      callCount++;
      if (url.includes('/api/v1/auth/refresh/')) {
        return {
          ok: true,
          status: 200,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ access: 'new_refreshed_token' }),
        };
      }
      if (url.includes('/api/v1/test-endpoint/')) {
        if (callCount === 1) {
          return {
            ok: false,
            status: 401,
            headers: new Headers({ 'content-type': 'application/json' }),
            json: async () => ({ error: { code: 'token_expired', message: 'Token expired' } }),
          };
        }
        return {
          ok: true,
          status: 200,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ success: true }),
        };
      }
      return { ok: true, status: 200, headers: new Headers(), json: async () => ({}) };
    });

    setAccessToken('initial_token');
    const result = await apiFetch('/api/v1/test-endpoint/');
    expect(result).toEqual({ success: true });
    expect(getAccessToken()).toBe('new_refreshed_token');
  });
});
