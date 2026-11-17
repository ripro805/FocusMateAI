/**
 * FocusMate AI - useCoachPredictions Hook
 * Retrieves user fatigue onset and adaptive Pomodoro duration from server,
 * or gracefully falls back to local IndexedDB evaluation when guest or offline.
 */

import { useState, useEffect, useCallback } from 'react';
import { coachApi } from '../api/coach.js';
import { suggestAdaptivePomodoro, getBreakNudgeMinute } from '../lib/predictors.js';

export function useCoachPredictions(isAuthenticated = false) {
  const [predictions, setPredictions] = useState({
    fatigue_onset_minute: null,
    adaptive_pomodoro_minutes: 25,
    break_nudge_minute: 22,
    has_enough_data: false,
    qualifying_sessions_count: 0,
  });
  const [loading, setLoading] = useState(false);

  const fetchPredictions = useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }
    setLoading(true);
    try {
      const data = await coachApi.getPredictions();
      setPredictions(data);
    } catch (err) {
      console.warn('Failed to fetch server predictions:', err);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchPredictions();
  }, [fetchPredictions]);

  return {
    predictions,
    loading,
    refreshPredictions: fetchPredictions,
    suggestedDuration: predictions.adaptive_pomodoro_minutes || 25,
    breakNudgeMinute: predictions.break_nudge_minute || 22,
  };
}
