/**
 * FocusMate AI - useEntitlements Hook
 * Server-driven entitlement manager with 72-hour offline UI caching.
 */

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { getUserEntitlements } from '../api/billing';

const CACHE_KEY = 'focusmate_entitlements_cache';
const OFFLINE_GRACE_MS = 72 * 60 * 60 * 1000; // 72 hours

const DEFAULT_FREE_ENTITLEMENTS = {
  tier: 'free',
  features: {
    unlimited_history: false,
    dashboard_history_days: 90,
    higher_coach_quotas: false,
    coach_weekly_plan_quota: 2,
    coach_debrief_quota: 5,
    coach_ask_quota: 10,
    extra_share_card_themes: false,
    higher_circle_limits: false,
    max_circle_memberships: 3,
    extended_weekly_report: false,
    cosmetic_themes: false,
  },
  premium_until: null,
  sources: [],
  in_grace_period: false,
  upsell_allowed: false,
};

export function useEntitlements() {
  const { user, isAuthenticated } = useAuth();
  const [entitlements, setEntitlements] = useState(() => {
    try {
      const stored = localStorage.getItem(CACHE_KEY);
      if (stored) {
        const { data, cachedAt } = JSON.parse(stored);
        if (Date.now() - cachedAt < OFFLINE_GRACE_MS) {
          return data;
        }
      }
    } catch (e) {
      // Ignore storage errors
    }
    return DEFAULT_FREE_ENTITLEMENTS;
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchEntitlements = useCallback(async () => {
    if (!isAuthenticated) {
      setEntitlements(DEFAULT_FREE_ENTITLEMENTS);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await getUserEntitlements();
      setEntitlements(data);
      try {
        localStorage.setItem(
          CACHE_KEY,
          JSON.stringify({ data, cachedAt: Date.now() })
        );
      } catch (e) {
        // LocalStorage full or private mode
      }
    } catch (err) {
      setError(err);
      // If network error, retain cached entitlements within grace
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchEntitlements();
  }, [fetchEntitlements]);

  const hasFeature = useCallback(
    (featureKey) => {
      if (!entitlements || !entitlements.features) return false;
      return Boolean(entitlements.features[featureKey]);
    },
    [entitlements]
  );

  return {
    tier: entitlements.tier || 'free',
    isPremium: entitlements.tier === 'premium',
    features: entitlements.features || DEFAULT_FREE_ENTITLEMENTS.features,
    premiumUntil: entitlements.premium_until,
    inGracePeriod: Boolean(entitlements.in_grace_period),
    upsellAllowed: Boolean(entitlements.upsell_allowed),
    sources: entitlements.sources || [],
    hasFeature,
    loading,
    error,
    refreshEntitlements: fetchEntitlements,
  };
}
