/**
 * FocusMate AI - Storage Utility
 * Safe wrapper around localStorage with error handling for quota, private mode, and corrupted JSON.
 * Includes in-memory fallback for non-browser / test / Node environments.
 */

export const STORAGE_KEYS = {
  CALIBRATION: 'focusmate.calibration.v1',
  SETTINGS: 'focusmate.settings.v1',
  CALIBRATION_SKIPPED: 'focusmate.calibration.skipped.v1',
};

// In-memory fallback store for SSR / unit testing environments
const memoryStorage = new Map();

/**
 * Safely retrieve and parse a JSON value from localStorage or memory store.
 * @param {string} key 
 * @param {any} defaultValue 
 * @returns {any}
 */
export function safeGet(key, defaultValue = null) {
  if (typeof window === 'undefined' || !window.localStorage) {
    return memoryStorage.has(key) ? memoryStorage.get(key) : defaultValue;
  }

  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null || raw === undefined) {
      return defaultValue;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`[Storage] Failed to read key "${key}":`, err);
    return defaultValue;
  }
}

/**
 * Safely serialize and store a value in localStorage or memory store.
 * @param {string} key 
 * @param {any} value 
 * @returns {boolean} Success indicator
 */
export function safeSet(key, value) {
  if (typeof window === 'undefined' || !window.localStorage) {
    memoryStorage.set(key, value);
    return true;
  }

  try {
    const serialized = JSON.stringify(value);
    window.localStorage.setItem(key, serialized);
    return true;
  } catch (err) {
    console.warn(`[Storage] Failed to write key "${key}":`, err);
    return false;
  }
}

/**
 * Safely remove an item from localStorage or memory store.
 * @param {string} key 
 * @returns {boolean}
 */
export function safeRemove(key) {
  if (typeof window === 'undefined' || !window.localStorage) {
    memoryStorage.delete(key);
    return true;
  }

  try {
    window.localStorage.removeItem(key);
    return true;
  } catch (err) {
    console.warn(`[Storage] Failed to remove key "${key}":`, err);
    return false;
  }
}
