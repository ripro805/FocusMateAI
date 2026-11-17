/**
 * FocusMate AI - Coach API Client
 * Wraps all 11 endpoints under /api/v1/coach/
 */

import { apiFetch } from './client.js';

export const coachApi = {
  /**
   * Get coach feature status, consent state, and daily quota usage.
   */
  async getStatus() {
    return apiFetch('/api/v1/coach/status/');
  },

  /**
   * Get privacy consent policy: allow-list, never-sent list, and version.
   */
  async getConsentInfo() {
    return apiFetch('/api/v1/coach/consent-info/');
  },

  /**
   * Grant or revoke coach privacy consent.
   * @param {boolean} granted
   * @param {number} version
   */
  async updateConsent(granted, version = 1) {
    return apiFetch('/api/v1/coach/consent/', {
      method: 'POST',
      body: JSON.stringify({ granted, version }),
    });
  },

  /**
   * Generate or retrieve cached 7-day weekly study plan.
   * @param {string} [week] - e.g. "2026-W47"
   */
  async getWeeklyPlan(week = null) {
    return apiFetch('/api/v1/coach/weekly-plan/', {
      method: 'POST',
      body: JSON.stringify(week ? { week } : {}),
    });
  },

  /**
   * Generate or retrieve session debrief for a session >= 10 minutes.
   * @param {string} sessionId
   */
  async getSessionDebrief(sessionId) {
    return apiFetch(`/api/v1/coach/debrief/${sessionId}/`, {
      method: 'POST',
    });
  },

  /**
   * Ask study stamina / pacing question with pre-filter crisis protection.
   * @param {string} question - max 300 characters
   */
  async askCoach(question) {
    return apiFetch('/api/v1/coach/ask/', {
      method: 'POST',
      body: JSON.stringify({ question }),
    });
  },

  /**
   * List historical coach reports (weekly plans & debriefs).
   * @param {number} [limit=20]
   * @param {string} [kind=null] - 'weekly_plan' | 'debrief'
   */
  async getReports(limit = 20, kind = null) {
    const params = new URLSearchParams();
    if (limit) params.set('limit', String(limit));
    if (kind) params.set('kind', kind);
    const qs = params.toString();
    return apiFetch(`/api/v1/coach/reports/${qs ? `?${qs}` : ''}`);
  },

  /**
   * Submit helpfulness feedback on a coach report.
   * @param {string} reportId
   * @param {boolean} helpful
   * @param {string} [comment]
   */
  async submitFeedback(reportId, helpful, comment = '') {
    return apiFetch(`/api/v1/coach/reports/${reportId}/feedback/`, {
      method: 'POST',
      body: JSON.stringify({ helpful, comment }),
    });
  },

  /**
   * Permanently delete all coach history, reports, and consents for user.
   */
  async deleteCoachData() {
    return apiFetch('/api/v1/coach/data/', {
      method: 'DELETE',
    });
  },

  /**
   * Get rule-based fatigue onset minute and adaptive Pomodoro suggestion.
   */
  async getPredictions() {
    return apiFetch('/api/v1/coach/predictions/');
  },

  /**
   * Provider & quota health check.
   */
  async getHealth() {
    return apiFetch('/api/v1/coach/health/');
  },
};
