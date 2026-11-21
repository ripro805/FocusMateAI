/**
 * FocusMate Companion - Nudges Manager
 * Implements non-punitive, rate-limited ladder: badge -> notification -> interstitial
 */

export class NudgesManager {
  constructor(options = {}) {
    this.gentleMode = options.gentleMode || false;
    this.notificationsEnabled = options.notificationsEnabled !== false;
    this.interstitialEnabled = options.interstitialEnabled || false;
    this.cooldownSeconds = options.cooldownSeconds || 60; // Min seconds between notifications
    this.lastNotificationTime = 0;
    this.snoozeUntil = 0;
  }

  snooze(minutes = 5) {
    this.snoozeUntil = Date.now() + minutes * 60 * 1000;
  }

  isSnoozed() {
    return Date.now() < this.snoozeUntil;
  }

  /**
   * Evaluates if a nudge should be delivered.
   * @param {Object} state - current session state
   * @param {string} state.category - 'study'|'mixed'|'offtask'|'neutral'
   * @param {number} state.currentOfftaskSeconds - continuous off-task duration in seconds
   * @returns {'none' | 'badge' | 'notification' | 'interstitial'}
   */
  checkNudge(state) {
    if (this.isSnoozed()) {
      return 'none';
    }

    if (state.category !== 'offtask') {
      return 'none';
    }

    const offtaskSec = state.currentOfftaskSeconds || 0;
    const now = Date.now();

    // 1. Interstitial page (if enabled and off-task for >= 120s)
    if (this.interstitialEnabled && offtaskSec >= 120 && !this.gentleMode) {
      if (now - this.lastNotificationTime >= this.cooldownSeconds * 1000) {
        this.lastNotificationTime = now;
        return 'interstitial';
      }
    }

    // 2. Notification (if enabled and off-task for >= 30s)
    if (this.notificationsEnabled && offtaskSec >= 30) {
      if (now - this.lastNotificationTime >= this.cooldownSeconds * 1000) {
        this.lastNotificationTime = now;
        return 'notification';
      }
    }

    // 3. Action badge (immediate when off-task >= 10s)
    if (offtaskSec >= 10) {
      return 'badge';
    }

    return 'none';
  }

  async applyBadge(chromeInstance, text, color = '#EF4444') {
    if (!chromeInstance?.action) return;
    try {
      await chromeInstance.action.setBadgeText({ text });
      await chromeInstance.action.setBadgeBackgroundColor({ color });
    } catch {
      // Ignore if unavailable
    }
  }

  async clearBadge(chromeInstance) {
    if (!chromeInstance?.action) return;
    try {
      await chromeInstance.action.setBadgeText({ text: '' });
    } catch {
      // Ignore
    }
  }
}
