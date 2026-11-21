/**
 * FocusMate Companion - Local Storage & Data Retention
 * Manages category overrides, 30-day retention purge, and user privacy data controls.
 */

const RETENTION_DAYS = 30;
const STORAGE_KEYS = {
  USER_OVERRIDES: 'fm_category_overrides',
  USER_IGNORED: 'fm_ignored_domains',
  SESSION_ALLOWED: 'fm_session_allowed_domains',
  DAILY_STATS: 'fm_daily_stats',
  SETTINGS: 'fm_settings',
};

export class StorageManager {
  constructor(storageApi = (typeof chrome !== 'undefined' ? chrome.storage?.local : null)) {
    this.storage = storageApi;
  }

  async get(key, defaultValue = null) {
    if (!this.storage) return defaultValue;
    try {
      const result = await this.storage.get(key);
      return result[key] !== undefined ? result[key] : defaultValue;
    } catch {
      return defaultValue;
    }
  }

  async set(key, value) {
    if (!this.storage) return;
    try {
      await this.storage.set({ [key]: value });
    } catch (err) {
      console.warn('FocusMate Storage set failed:', err);
    }
  }

  async getSettings() {
    return this.get(STORAGE_KEYS.SETTINGS, {
      gentleMode: false,
      notificationsEnabled: true,
      interstitialEnabled: false,
      retentionDays: RETENTION_DAYS,
    });
  }

  async saveSettings(settings) {
    await this.set(STORAGE_KEYS.SETTINGS, settings);
  }

  async getCategoryOverrides() {
    return this.get(STORAGE_KEYS.USER_OVERRIDES, {});
  }

  async setCategoryOverride(domain, category) {
    const overrides = await this.getCategoryOverrides();
    overrides[domain] = category;
    await this.set(STORAGE_KEYS.USER_OVERRIDES, overrides);
  }

  async removeCategoryOverride(domain) {
    const overrides = await this.getCategoryOverrides();
    delete overrides[domain];
    await this.set(STORAGE_KEYS.USER_OVERRIDES, overrides);
  }

  async getIgnoredDomains() {
    return this.get(STORAGE_KEYS.USER_IGNORED, []);
  }

  async addIgnoredDomain(domain) {
    const ignored = new Set(await this.getIgnoredDomains());
    ignored.add(domain);
    await this.set(STORAGE_KEYS.USER_IGNORED, Array.from(ignored));
  }

  async removeIgnoredDomain(domain) {
    const ignored = new Set(await this.getIgnoredDomains());
    ignored.delete(domain);
    await this.set(STORAGE_KEYS.USER_IGNORED, Array.from(ignored));
  }

  async getSessionAllowed() {
    return this.get(STORAGE_KEYS.SESSION_ALLOWED, []);
  }

  async addSessionAllowed(domain) {
    const allowed = new Set(await this.getSessionAllowed());
    allowed.add(domain);
    await this.set(STORAGE_KEYS.SESSION_ALLOWED, Array.from(allowed));
  }

  async clearSessionAllowed() {
    await this.set(STORAGE_KEYS.SESSION_ALLOWED, []);
  }

  async recordDailySummary(dateStr, summary) {
    const dailyStats = await this.get(STORAGE_KEYS.DAILY_STATS, {});
    const existing = dailyStats[dateStr] || {
      study_seconds: 0,
      offtask_seconds: 0,
      mixed_seconds: 0,
      tab_switches: 0,
    };

    dailyStats[dateStr] = {
      study_seconds: existing.study_seconds + (summary.web_study_seconds || 0),
      offtask_seconds: existing.offtask_seconds + (summary.web_offtask_seconds || 0),
      mixed_seconds: existing.mixed_seconds + (summary.web_mixed_seconds || 0),
      tab_switches: existing.tab_switches + (summary.web_tab_switches || 0),
    };

    await this.set(STORAGE_KEYS.DAILY_STATS, dailyStats);
    await this.purgeOldData();
  }

  async purgeOldData() {
    const dailyStats = await this.get(STORAGE_KEYS.DAILY_STATS, {});
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - RETENTION_DAYS);
    const cutoffStr = cutoffDate.toISOString().split('T')[0];

    let changed = false;
    for (const d of Object.keys(dailyStats)) {
      if (d < cutoffStr) {
        delete dailyStats[d];
        changed = true;
      }
    }

    if (changed) {
      await this.set(STORAGE_KEYS.DAILY_STATS, dailyStats);
    }
  }

  async deleteAllData() {
    if (!this.storage) return;
    try {
      await this.storage.clear();
    } catch (err) {
      console.warn('Failed to clear storage:', err);
    }
  }
}
