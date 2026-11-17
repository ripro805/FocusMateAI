/**
 * FocusMate AI - useGamification Hook
 * Manages gamification state (XP, Level, Streak, Freezes, Badges, Quests),
 * switching cleanly between authenticated server endpoints and pure on-device IndexedDB calculations for guests.
 */

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { getGuestSessions } from '../lib/syncQueue.js';
import { computeGamificationState } from '../lib/gamification/index.js';
import * as gamificationApi from '../api/gamification.js';

export function useGamification() {
  const { isAuthenticated, user } = useAuth();
  const [stats, setStats] = useState({
    total_xp: 0,
    level: 1,
    level_title: 'Novice',
    current_xp_in_level: 0,
    xp_needed_for_next: 100,
    level_progress: 0,
    current_streak: 0,
    longest_streak: 0,
    freezes_available: 2,
    qualifying_days_count: 0,
    badges_count: 0,
    total_badges: 25,
  });

  const [quests, setQuests] = useState([]);
  const [badges, setBadges] = useState([]);
  const [streakCalendar, setStreakCalendar] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchGamification = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      if (isAuthenticated) {
        // Authenticated mode: Query server
        const [meData, badgesData, calData] = await Promise.all([
          gamificationApi.getGamificationMe(),
          gamificationApi.getBadges(),
          gamificationApi.getStreakCalendar(45),
        ]);

        setStats(meData.stats);
        setQuests(meData.quests || []);
        setBadges(badgesData.badges || []);
        setStreakCalendar(calData.days || []);
      } else {
        // Guest mode: Pure on-device calculation from IndexedDB sessions
        const guestSessions = (await getGuestSessions()) || [];
        const computed = computeGamificationState(guestSessions, {
          userId: 'guest',
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Dhaka',
          dailyGoalMinutes: 120,
        });

        setStats({
          total_xp: computed.stats.total_xp,
          level: computed.stats.level,
          level_title: computed.stats.level_title,
          current_xp_in_level: computed.stats.current_xp_in_level,
          xp_needed_for_next: computed.stats.xp_needed_for_next,
          level_progress: computed.stats.level_progress,
          current_streak: computed.stats.current_streak,
          longest_streak: computed.stats.longest_streak,
          freezes_available: computed.stats.freezes_available,
          qualifying_days_count: computed.stats.qualifying_days_count,
          badges_count: computed.stats.badges_count,
          total_badges: computed.stats.total_badges,
        });

        setQuests(computed.quests || []);
        setBadges(computed.badges || []);
        setStreakCalendar(computed.calendar || []);
      }
    } catch (err) {
      console.warn('[useGamification] Fetch error:', err);
      setError(err.message || 'Failed to load gamification data');
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchGamification();
  }, [fetchGamification]);

  // Optimistically apply post-session rewards
  const applyRewards = useCallback((rewards) => {
    if (!rewards) return;
    setStats((prev) => {
      const addedXp = rewards.xp_earned || rewards.xpEarned || 0;
      const newTotal = prev.total_xp + addedXp;
      const nextLevel = rewards.new_level || rewards.newLevel || prev.level;
      const nextStreak = rewards.streak_applied !== undefined ? rewards.streak_applied : (rewards.streak !== undefined ? rewards.streak : prev.current_streak);
      const nextFreezes = rewards.freezes_remaining !== undefined ? rewards.freezes_remaining : (rewards.freezesRemaining !== undefined ? rewards.freezesRemaining : prev.freezes_available);

      return {
        ...prev,
        total_xp: newTotal,
        level: nextLevel,
        current_streak: nextStreak,
        freezes_available: nextFreezes,
      };
    });

    // Refresh full state to sync quests and badges
    setTimeout(() => {
      fetchGamification();
    }, 1200);
  }, [fetchGamification]);

  return {
    stats,
    quests,
    badges,
    streakCalendar,
    isLoading,
    error,
    refresh: fetchGamification,
    applyRewards,
  };
}
