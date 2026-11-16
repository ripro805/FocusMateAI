/**
 * FocusMate AI - IndexedDB Wrapper
 * Lightweight, zero-dependency promise-based store for offline queue, crash drafts, and guest sessions.
 */

const DB_NAME = 'focusmate_db';
const DB_VERSION = 1;

export const STORES = {
  QUEUE: 'queue',
  DRAFTS: 'drafts',
  GUEST_SESSIONS: 'guestSessions',
};

// In-memory fallback if IndexedDB is unavailable (e.g., private window restrictions or node test env)
const memoryStore = {
  [STORES.QUEUE]: new Map(),
  [STORES.DRAFTS]: new Map(),
  [STORES.GUEST_SESSIONS]: new Map(),
};

function hasIndexedDB() {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

/**
 * Open (or create) the IndexedDB database.
 * @returns {Promise<IDBDatabase|null>}
 */
export function openDB() {
  if (!hasIndexedDB()) {
    return Promise.resolve(null);
  }

  return new Promise((resolve, reject) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        // Offline sync queue: keyed by client_id
        if (!db.objectStoreNames.contains(STORES.QUEUE)) {
          db.createObjectStore(STORES.QUEUE, { keyPath: 'client_id' });
        }
        // Crash recovery drafts: keyed by 'key' (e.g. 'active_session')
        if (!db.objectStoreNames.contains(STORES.DRAFTS)) {
          db.createObjectStore(STORES.DRAFTS, { keyPath: 'key' });
        }
        // Guest study sessions: keyed by client_id
        if (!db.objectStoreNames.contains(STORES.GUEST_SESSIONS)) {
          db.createObjectStore(STORES.GUEST_SESSIONS, { keyPath: 'client_id' });
        }
      };

      request.onsuccess = (event) => resolve(event.target.result);
      request.onerror = (event) => {
        console.warn('[FocusMate IDB] Error opening database, falling back to memory:', event.target.error);
        resolve(null);
      };
    } catch (err) {
      console.warn('[FocusMate IDB] Exception opening database:', err);
      resolve(null);
    }
  });
}

/**
 * Get item by key from a store.
 */
export async function idbGet(storeName, key) {
  const db = await openDB();
  if (!db) {
    return memoryStore[storeName]?.get(key) || null;
  }

  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.get(key);

      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    } catch (err) {
      resolve(memoryStore[storeName]?.get(key) || null);
    }
  });
}

/**
 * Get all items from a store.
 */
export async function idbGetAll(storeName) {
  const db = await openDB();
  if (!db) {
    return Array.from(memoryStore[storeName]?.values() || []);
  }

  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();

      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    } catch (err) {
      resolve(Array.from(memoryStore[storeName]?.values() || []));
    }
  });
}

/**
 * Put / Set an item into a store.
 */
export async function idbSet(storeName, value) {
  const db = await openDB();
  if (!db) {
    const key = value.key || value.client_id;
    if (key) memoryStore[storeName]?.set(key, value);
    return value;
  }

  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.put(value);

      req.onsuccess = () => resolve(value);
      req.onerror = () => reject(req.error);
    } catch (err) {
      const key = value.key || value.client_id;
      if (key) memoryStore[storeName]?.set(key, value);
      resolve(value);
    }
  });
}

/**
 * Delete an item from a store by key.
 */
export async function idbDelete(storeName, key) {
  const db = await openDB();
  if (!db) {
    memoryStore[storeName]?.delete(key);
    return true;
  }

  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.delete(key);

      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    } catch (err) {
      memoryStore[storeName]?.delete(key);
      resolve(true);
    }
  });
}

/**
 * Clear all items from a store.
 */
export async function idbClear(storeName) {
  const db = await openDB();
  if (!db) {
    memoryStore[storeName]?.clear();
    return true;
  }

  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.clear();

      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    } catch (err) {
      memoryStore[storeName]?.clear();
      resolve(true);
    }
  });
}
