/**
 * FocusMate AI - Offline Sync Queue
 * Manages local session persistence, exponential backoff retries,
 * network/visibility triggers, and bulk API synchronization.
 */

import { idbGet, idbGetAll, idbSet, idbDelete, idbClear, STORES } from './idb.js';
import { bulkCreateSessions } from '../api/sessions.js';
import { getAccessToken, subscribeAuth } from '../api/client.js';

const BACKOFF_DELAYS = [2000, 8000, 30000, 120000]; // 2s, 8s, 30s, 2m

let retryAttempt = 0;
let retryTimeout = null;
let isSyncing = false;
const syncListeners = new Set();

export function isOnline() {
  return typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
}

export function subscribeSyncStatus(callback) {
  syncListeners.add(callback);
  // Send initial status
  notifyStatus();
  return () => syncListeners.delete(callback);
}

async function notifyStatus() {
  const pending = await getPendingQueueCount();
  const guest = await getGuestSessionCount();
  const status = {
    isSyncing,
    pendingCount: pending,
    guestCount: guest,
    isOnline: isOnline(),
  };

  syncListeners.forEach((fn) => {
    try {
      fn(status);
    } catch (e) {
      console.error('[Sync Listener Error]', e);
    }
  });
}

export async function getPendingQueueCount() {
  try {
    const items = await idbGetAll(STORES.QUEUE);
    return items ? items.length : 0;
  } catch {
    return 0;
  }
}

export async function getGuestSessionCount() {
  try {
    const items = await idbGetAll(STORES.GUEST_SESSIONS);
    return items ? items.length : 0;
  } catch {
    return 0;
  }
}

export async function getGuestSessions() {
  return await idbGetAll(STORES.GUEST_SESSIONS);
}

/**
 * Save a completed session.
 * If user is authenticated, places in sync queue and attempts upload.
 * If guest, saves in guestSessions store.
 */
export async function saveSessionLocally(payload, isGuest = false) {
  if (isGuest) {
    await idbSet(STORES.GUEST_SESSIONS, payload);
    notifyStatus();
    return { queued: false, guest: true, client_id: payload.client_id };
  }

  await idbSet(STORES.QUEUE, payload);
  notifyStatus();

  // Try immediate sync
  triggerSync();
  return { queued: true, guest: false, client_id: payload.client_id };
}

/**
 * Delete a session from local storage (either guest or queue).
 */
export async function deleteLocalSession(clientId) {
  await idbDelete(STORES.QUEUE, clientId);
  await idbDelete(STORES.GUEST_SESSIONS, clientId);
  notifyStatus();
}

/**
 * Migrate guest sessions into the user's sync queue upon login/registration.
 */
export async function importGuestSessions() {
  const guestSessions = await idbGetAll(STORES.GUEST_SESSIONS);
  if (!guestSessions || guestSessions.length === 0) return 0;

  for (const session of guestSessions) {
    await idbSet(STORES.QUEUE, session);
  }

  await idbClear(STORES.GUEST_SESSIONS);
  notifyStatus();

  triggerSync();
  return guestSessions.length;
}

/**
 * Process the sync queue.
 */
export async function triggerSync() {
  if (isSyncing) return;

  const token = getAccessToken();
  if (!token) {
    // User not authenticated; wait until login
    return;
  }

  if (!isOnline()) {
    return;
  }

  const queueItems = await idbGetAll(STORES.QUEUE);
  if (!queueItems || queueItems.length === 0) {
    retryAttempt = 0;
    if (retryTimeout) clearTimeout(retryTimeout);
    return;
  }

  isSyncing = true;
  notifyStatus();

  try {
    const res = await bulkCreateSessions(queueItems);
    // Backend returns 207 Multi-Status with { results: [{ client_id, status, error }] }
    if (res && Array.isArray(res.results)) {
      for (const item of res.results) {
        if (item.status === 'created' || item.status === 'duplicate') {
          // Successfully uploaded or already existed on server -> remove from queue
          await idbDelete(STORES.QUEUE, item.client_id);
        } else if (item.status === 'error') {
          // Bad payload (validation error) -> discard to avoid blocking queue
          console.warn(`[Sync Queue] Session ${item.client_id} rejected by server:`, item.error);
          await idbDelete(STORES.QUEUE, item.client_id);
        }
      }
    }

    // Reset backoff on successful request
    retryAttempt = 0;
  } catch (err) {
    console.warn('[Sync Queue] Upload failed, scheduling retry:', err.message);

    if (err.status === 401) {
      // Auth expired; stop retrying until user re-authenticates
      isSyncing = false;
      notifyStatus();
      return;
    }

    // Schedule backoff retry
    const delay = BACKOFF_DELAYS[Math.min(retryAttempt, BACKOFF_DELAYS.length - 1)];
    retryAttempt += 1;

    if (retryTimeout) clearTimeout(retryTimeout);
    retryTimeout = setTimeout(() => {
      triggerSync();
    }, delay);
  } finally {
    isSyncing = false;
    notifyStatus();
  }
}

// Window and auth event bindings (browser only)
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    retryAttempt = 0;
    triggerSync();
  });

  window.addEventListener('offline', () => {
    notifyStatus();
  });

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && isOnline()) {
        triggerSync();
      }
    });
  }

  // Subscribe to auth events: when token is refreshed or login happens, trigger sync
  subscribeAuth((event) => {
    if (event === 'TOKEN_REFRESHED' || event === 'LOGIN') {
      retryAttempt = 0;
      triggerSync();
    }
  });
}
