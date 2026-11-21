/**
 * FocusMate AI - Companion Extension Bridge
 * Connects web application to Chrome/Edge companion extension.
 * Gracefully degrades when extension is not installed or permissions are missing.
 */

import {
  DEFAULT_EXTENSION_ID,
  EXTENSION_STORAGE_KEY,
  EXTENSION_MESSAGE_TYPES,
  EXTENSION_STATUS,
} from './constants.js';

export class ExtensionBridge {
  constructor(customExtensionId = null) {
    this.extensionId =
      customExtensionId ||
      (typeof localStorage !== 'undefined'
        ? localStorage.getItem(EXTENSION_STORAGE_KEY)
        : null) ||
      DEFAULT_EXTENSION_ID;

    this.port = null;
    this.status = EXTENSION_STATUS.NOT_INSTALLED;
    this.listeners = new Set();
    this.lastLivePayload = null;
  }

  setExtensionId(id) {
    this.extensionId = id;
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(EXTENSION_STORAGE_KEY, id);
    }
    this.disconnect();
    this.checkInstalled();
  }

  subscribe(callback) {
    this.listeners.add(callback);
    if (this.lastLivePayload) {
      callback(this.lastLivePayload);
    }
    return () => this.listeners.delete(callback);
  }

  _notify(data) {
    this.lastLivePayload = data;
    for (const cb of this.listeners) {
      try {
        cb(data);
      } catch (err) {
        console.warn('Extension bridge listener error:', err);
      }
    }
  }

  hasRuntime() {
    return typeof chrome !== 'undefined' && !!chrome.runtime?.sendMessage;
  }

  /**
   * Pings the extension to verify if it is installed and responsive.
   * @returns {Promise<{ installed: boolean, version?: string, error?: string }>}
   */
  async checkInstalled() {
    if (!this.hasRuntime()) {
      this.status = EXTENSION_STATUS.NOT_INSTALLED;
      return { installed: false, error: 'chrome.runtime not available' };
    }

    try {
      const response = await new Promise((resolve) => {
        chrome.runtime.sendMessage(
          this.extensionId,
          { type: EXTENSION_MESSAGE_TYPES.PING },
          (res) => {
            if (chrome.runtime.lastError) {
              resolve({ installed: false, error: chrome.runtime.lastError.message });
            } else if (res && res.ok) {
              resolve({ installed: true, version: res.version, activeSession: res.activeSession });
            } else {
              resolve({ installed: false, error: 'Invalid handshake response' });
            }
          }
        );
      });

      this.status = response.installed ? EXTENSION_STATUS.CONNECTED : EXTENSION_STATUS.NOT_INSTALLED;
      return response;
    } catch (err) {
      this.status = EXTENSION_STATUS.NOT_INSTALLED;
      return { installed: false, error: err.message };
    }
  }

  /**
   * Opens live port for 1 Hz real-time status updates from extension.
   */
  connectPort() {
    if (!this.hasRuntime() || this.port) return;

    try {
      this.port = chrome.runtime.connect(this.extensionId);
      this.status = EXTENSION_STATUS.CONNECTED;

      this.port.onMessage.addListener((msg) => {
        this._notify(msg);
      });

      this.port.onDisconnect.addListener(() => {
        this.port = null;
        this.status = EXTENSION_STATUS.DISCONNECTED;
      });
    } catch {
      this.port = null;
      this.status = EXTENSION_STATUS.NOT_INSTALLED;
    }
  }

  disconnect() {
    if (this.port) {
      try {
        this.port.disconnect();
      } catch {}
      this.port = null;
    }
    this.status = EXTENSION_STATUS.DISCONNECTED;
  }

  /**
   * Sends generic message to extension.
   */
  async send(type, payload = {}) {
    if (!this.hasRuntime()) return { ok: false, error: 'Not installed' };

    return new Promise((resolve) => {
      chrome.runtime.sendMessage(this.extensionId, { type, payload }, (res) => {
        if (chrome.runtime.lastError) {
          resolve({ ok: false, error: chrome.runtime.lastError.message });
        } else {
          resolve(res || { ok: true });
        }
      });
    });
  }

  async startSession(sessionId, allowedDomains = []) {
    this.connectPort();
    const res = await this.send(EXTENSION_MESSAGE_TYPES.START_SESSION, {
      sessionId,
      allowedDomains,
    });
    if (res.ok) {
      this.status = EXTENSION_STATUS.TRACKING;
    }
    return res;
  }

  async endSession() {
    const res = await this.send(EXTENSION_MESSAGE_TYPES.END_SESSION);
    this.status = EXTENSION_STATUS.CONNECTED;
    return res.summary || null;
  }

  async updatePhase(phase) {
    return this.send(EXTENSION_MESSAGE_TYPES.UPDATE_PHASE, { phase });
  }

  async updateAppState(appState) {
    return this.send(EXTENSION_MESSAGE_TYPES.UPDATE_APP_STATE, { appState });
  }

  async allowDomain(domain) {
    return this.send(EXTENSION_MESSAGE_TYPES.ALLOW_DOMAIN, { domain });
  }

  async getSummary() {
    const res = await this.send(EXTENSION_MESSAGE_TYPES.GET_SUMMARY);
    return res.ok ? res.summary : null;
  }

  async getTopDomains(limit = 5) {
    const res = await this.send(EXTENSION_MESSAGE_TYPES.GET_TOP_DOMAINS, { limit });
    return res.ok ? res.topDomains : [];
  }
}

// Global bridge singleton
export const extensionBridge = new ExtensionBridge();
