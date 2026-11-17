/**
 * FocusMate AI - useCoach Hook
 * Manages coach state, consent, quotas, weekly plan, and Q&A.
 */

import { useState, useEffect, useCallback } from 'react';
import { coachApi } from '../api/coach.js';

export function useCoach() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [weeklyPlan, setWeeklyPlan] = useState(null);
  const [reports, setReports] = useState([]);

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await coachApi.getStatus();
      setStatus(data);
      return data;
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus().catch(() => {});
  }, [fetchStatus]);

  const grantConsent = useCallback(async (version = 1) => {
    setLoading(true);
    setError(null);
    try {
      const res = await coachApi.updateConsent(true, version);
      await fetchStatus();
      return res;
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [fetchStatus]);

  const revokeConsent = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await coachApi.updateConsent(false);
      await fetchStatus();
      return res;
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [fetchStatus]);

  const deleteCoachData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await coachApi.deleteCoachData();
      setWeeklyPlan(null);
      setReports([]);
      await fetchStatus();
      return res;
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [fetchStatus]);

  const loadWeeklyPlan = useCallback(async (week = null) => {
    setLoading(true);
    setError(null);
    try {
      const res = await coachApi.getWeeklyPlan(week);
      setWeeklyPlan(res);
      await fetchStatus();
      return res;
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [fetchStatus]);

  const askCoach = useCallback(async (question) => {
    setError(null);
    try {
      const res = await coachApi.askCoach(question);
      await fetchStatus();
      return res;
    } catch (err) {
      setError(err);
      throw err;
    }
  }, [fetchStatus]);

  const loadReports = useCallback(async (limit = 20, kind = null) => {
    try {
      const data = await coachApi.getReports(limit, kind);
      setReports(data.results || data);
      return data;
    } catch (err) {
      console.warn('Could not load coach reports:', err);
    }
  }, []);

  return {
    status,
    loading,
    error,
    weeklyPlan,
    reports,
    fetchStatus,
    grantConsent,
    revokeConsent,
    deleteCoachData,
    loadWeeklyPlan,
    askCoach,
    loadReports,
  };
}
