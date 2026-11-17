/**
 * FocusMate AI - Gamification API Client
 * Endpoints for stats, XP ledger, badges, streak calendar, and recompute.
 */

import { apiFetch } from './client.js';

export async function getGamificationMe() {
  return await apiFetch('/api/v1/gamification/me/');
}

export async function getXPHistory(page = 1, pageSize = 20) {
  return await apiFetch(`/api/v1/gamification/xp-history/?page=${page}&page_size=${pageSize}`);
}

export async function getBadges() {
  return await apiFetch('/api/v1/gamification/badges/');
}

export async function getStreakCalendar(days = 60) {
  return await apiFetch(`/api/v1/gamification/streak-calendar/?days=${days}`);
}

export async function recomputeGamification() {
  return await apiFetch('/api/v1/gamification/recompute/', { method: 'POST' });
}

export async function getShareData() {
  return await apiFetch('/api/v1/gamification/share-data/');
}
