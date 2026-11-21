/**
 * FocusMate Companion - Service Worker
 * Manifest V3 background worker orchestrating tabs, windows, alarms, nudges and messaging.
 * ZERO network access (CSP connect-src 'none').
 */

import { extractDomain } from './domain.js';
import { classifyDomain } from './categories.js';
import { WebAccountingEngine } from './accounting.js';
import { NudgesManager } from './nudges.js';
import { StorageManager } from './storage.js';
import { handleExternalMessage } from './messaging.js';

const storage = new StorageManager();
const engine = new WebAccountingEngine();
const nudges = new NudgesManager();

let livePorts = new Set();

// Initialize settings from storage
async function initSettings() {
  const settings = await storage.getSettings();
  nudges.gentleMode = settings.gentleMode || false;
  nudges.notificationsEnabled = settings.notificationsEnabled !== false;
  nudges.interstitialEnabled = settings.interstitialEnabled || false;
}

initSettings();

// Helper to determine active tab's domain and category
async function updateActiveTabContext() {
  try {
    const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!tabs || tabs.length === 0 || !tabs[0].url) {
      return;
    }

    const tab = tabs[0];
    const domain = extractDomain(tab.url);
    const overrides = await storage.getCategoryOverrides();
    const ignored = await storage.getIgnoredDomains();
    const sessionAllowed = await storage.getSessionAllowed();

    const category = classifyDomain(domain, {
      sessionAllowed,
      userIgnored: ignored,
      userOverrides: overrides,
    });

    engine.onTabSwitch(domain, category, !!tab.audible);
    broadcastLiveStatus();
  } catch {
    // Ignore permissions/query errors
  }
}

// Push 1 Hz live status to connected web app ports
function broadcastLiveStatus() {
  if (livePorts.size === 0) return;

  const payload = {
    category: engine.currentCategory,
    activeSession: !!engine.activeSessionId,
    paused: engine.isPaused,
    summary: engine.getSummary(),
  };

  for (const port of livePorts) {
    try {
      port.postMessage(payload);
    } catch {
      livePorts.delete(port);
    }
  }
}

// 1-second alarm ticker for accounting
chrome.alarms.create('fm_tick', { periodInMinutes: 1 / 60 });
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== 'fm_tick') return;

  const tickResult = engine.tick(Date.now());
  if (tickResult && engine.activeSessionId) {
    // Check nudges
    const nudgeAction = nudges.checkNudge({
      category: tickResult.category,
      currentOfftaskSeconds: tickResult.currentOfftaskSeconds,
    });

    if (nudgeAction === 'badge') {
      nudges.applyBadge(chrome, 'OFF', '#EF4444');
      engine.nudgesShown += 1;
    } else if (nudgeAction === 'notification') {
      nudges.applyBadge(chrome, 'WARN', '#F59E0B');
      engine.nudgesShown += 1;
      chrome.notifications?.create({
        type: 'basic',
        iconUrl: chrome.runtime.getURL('icons/icon48.png'),
        title: 'FocusMate: Mindful Check-in',
        message: "You're browsing an off-task site during your study session. Ready to get back to focus?",
        priority: 1,
      });
    } else if (nudgeAction === 'interstitial') {
      engine.nudgesShown += 1;
      chrome.tabs.create({ url: chrome.runtime.getURL('src/interstitial/pause.html') });
    } else if (tickResult.category !== 'offtask') {
      nudges.clearBadge(chrome);
    }

    broadcastLiveStatus();
  }
});

// Event listeners for tabs and windows
chrome.tabs.onActivated.addListener(() => {
  updateActiveTabContext();
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.url || changeInfo.audible !== undefined) {
    updateActiveTabContext();
  }
});

chrome.windows.onFocusChanged.addListener((windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) {
    engine.setWindowFocus(false);
  } else {
    engine.setWindowFocus(true);
    updateActiveTabContext();
  }
});

chrome.idle?.onStateChanged.addListener((newState) => {
  engine.setIdleState(newState === 'idle' || newState === 'locked');
});

// External message handling from web app
chrome.runtime.onMessageExternal.addListener((message, sender, sendResponse) => {
  const result = handleExternalMessage(engine, storage, message, sender);
  sendResponse(result);
  return true;
});

// External port connection for live 1 Hz stream
chrome.runtime.onConnectExternal.addListener((port) => {
  livePorts.add(port);
  port.onDisconnect.addListener(() => {
    livePorts.delete(port);
  });
  // Initial status push
  broadcastLiveStatus();
});

// Purge old retention data on startup
chrome.runtime.onStartup.addListener(() => {
  storage.purgeOldData();
});
chrome.runtime.onInstalled.addListener(() => {
  storage.purgeOldData();
});
