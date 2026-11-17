/**
 * FocusMate AI - Unified Analytics Hook
 * Automatically toggles between REST API (for authenticated students)
 * and pure local computation (for guest users), returning identical JSON data models.
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSync } from '../../context/SyncContext.jsx';
import * as analyticsApi from '../../api/analytics.js';
import * as pureAnalytics from '../../lib/analytics/index.js';

export function useAnalytics(initialRange = '30d', initialSubject = null) {
  const { isAuthenticated, user } = useAuth();
  const { getGuestSessions } = useSync();

  const [range, setRange] = useState(initialRange);
  const [subjectId, setSubjectId] = useState(initialSubject);
  const [comparePrevious, setComparePrevious] = useState(true);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [overview, setOverview] = useState(null);
  const [daily, setDaily] = useState([]);
  const [stateSplit, setStateSplit] = useState(null);
  const [hourly, setHourly] = useState({ hourly: [], best_hours: [], worst_hours: [] });
  const [weekdayHour, setWeekdayHour] = useState([]);
  const [heatmap, setHeatmap] = useState({ days: [], quantiles: {} });
  const [subjects, setSubjects] = useState([]);
  const [durationBuckets, setDurationBuckets] = useState([]);
  const [insights, setInsights] = useState([]);

  const tz = user?.profile?.timezone || pureAnalytics.getDefaultTimezone();
  const dailyGoalMinutes = user?.profile?.daily_goal_minutes || 120;

  // In-memory cache by key: `${range}_${subjectId}_${isAuthenticated}`
  const cacheRef = useRef(new Map());

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    const cacheKey = `${range}_${subjectId || 'all'}_${isAuthenticated}`;

    try {
      if (isAuthenticated) {
        // Logged-in user: Call backend REST API endpoints in parallel
        const [
          overviewRes,
          dailyRes,
          stateSplitRes,
          hourlyRes,
          weekdayHourRes,
          heatmapRes,
          subjectsRes,
          durationBucketsRes,
          insightsRes,
        ] = await Promise.all([
          analyticsApi.getOverview(range, subjectId),
          analyticsApi.getDaily(range, subjectId),
          analyticsApi.getStateSplit(range, subjectId),
          analyticsApi.getHourly(range, subjectId),
          analyticsApi.getWeekdayHour(range, subjectId),
          analyticsApi.getHeatmap(),
          analyticsApi.getSubjects(range),
          analyticsApi.getDurationBuckets(range, subjectId),
          analyticsApi.getInsights(range, subjectId),
        ]);

        setOverview(overviewRes);
        setDaily(dailyRes || []);
        setStateSplit(stateSplitRes);
        setHourly(hourlyRes || { hourly: [], best_hours: [], worst_hours: [] });
        setWeekdayHour(weekdayHourRes || []);
        setHeatmap(heatmapRes || { days: [], quantiles: {} });
        setSubjects(subjectsRes || []);
        setDurationBuckets(durationBucketsRes || []);
        setInsights(insightsRes || []);
      } else {
        // Guest mode: Read local sessions from IndexedDB and compute purely client-side
        const guestSessions = await getGuestSessions();

        const overviewRes = pureAnalytics.computeOverview(guestSessions, range, subjectId, tz, dailyGoalMinutes);
        const dailyRes = pureAnalytics.computeDaily(guestSessions, range, subjectId, tz);
        const stateSplitRes = pureAnalytics.computeStateSplit(guestSessions, range, subjectId, tz);
        const hourlyRes = pureAnalytics.computeHourly(guestSessions, range, subjectId, tz);
        const weekdayHourRes = pureAnalytics.computeWeekdayHour(guestSessions, range, subjectId, tz);
        const heatmapRes = pureAnalytics.computeHeatmap(guestSessions, tz, dailyGoalMinutes);
        const subjectsRes = pureAnalytics.computeSubjects(guestSessions, range, tz);
        const durationBucketsRes = pureAnalytics.computeDurationBuckets(guestSessions, range, subjectId, tz);
        const insightsRes = pureAnalytics.computeInsights(guestSessions, range, subjectId, tz, dailyGoalMinutes);

        setOverview(overviewRes);
        setDaily(dailyRes || []);
        setStateSplit(stateSplitRes);
        setHourly(hourlyRes || { hourly: [], best_hours: [], worst_hours: [] });
        setWeekdayHour(weekdayHourRes || []);
        setHeatmap(heatmapRes || { days: [], quantiles: {} });
        setSubjects(subjectsRes || []);
        setDurationBuckets(durationBucketsRes || []);
        setInsights(insightsRes || []);
      }
    } catch (err) {
      console.error('[useAnalytics] Error loading analytics:', err);
      setError(err.message || 'Failed to load study analytics');
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, range, subjectId, tz, dailyGoalMinutes, getGuestSessions]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Minimum data guard check: at least 3 sessions and at least 30 minutes (1800s)
  const hasMinimumData = overview && overview.sessions_count >= 3 && overview.total_seconds >= 1800;

  return {
    range,
    setRange,
    subjectId,
    setSubjectId,
    comparePrevious,
    setComparePrevious,
    isLoading,
    error,
    refetch: loadData,
    hasMinimumData,
    overview,
    daily,
    stateSplit,
    hourly,
    weekdayHour,
    heatmap,
    subjects,
    durationBuckets,
    insights,
    dailyGoalMinutes,
    timezone: tz,
  };
}
