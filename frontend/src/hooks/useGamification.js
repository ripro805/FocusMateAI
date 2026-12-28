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

        const rawStats = meData?.stats || meData || {};
        const badgeList = badgesData?.badges || [];
        const earnedBadges = badgeList.filter((b) => b.earned);
        const lvl = rawStats.level ?? 1;

        setStats({
          total_xp: rawStats.total_xp ?? 0,
          level: lvl,
          level_title: rawStats.level_title || `Lv.${lvl}`,
          current_xp_in_level: rawStats.current_xp_in_level ?? rawStats.xp_into_level ?? 0,
          xp_needed_for_next: rawStats.xp_needed_for_next ?? rawStats.xp_for_next_level ?? 100,
          level_progress: rawStats.level_progress ?? rawStats.progress ?? 0,
          current_streak: rawStats.current_streak ?? rawStats.streak?.current ?? 0,
          longest_streak: rawStats.longest_streak ?? rawStats.streak?.longest ?? 0,
          freezes_available: rawStats.freezes_available ?? rawStats.streak?.freezes_available ?? 2,
          qualifying_days_count: rawStats.qualifying_days_count ?? rawStats.streak?.qualifying_days_count ?? 0,
          badges_count: rawStats.badges_count ?? earnedBadges.length,
          total_badges: rawStats.total_badges ?? (badgeList.length || 25),
        });
        setQuests(meData?.quests || meData?.today_quests || []);
        setBadges(badgeList);
        setStreakCalendar(calData?.days || []);
      } else {
        // Guest mode: Pure on-device calculation from IndexedDB sessions
        const guestSessions = (await getGuestSessions()) || [];
        const computed = computeGamificationState(guestSessions, [], {
          user_id: 'guest',
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Dhaka',
          daily_goal_minutes: 120,
        });

        const earnedBadges = (computed.badges || []).filter((b) => b.earned);
        setStats({
          total_xp: computed.total_xp ?? 0,
          level: computed.level ?? 1,
          level_title: computed.level_title || `Lv.${computed.level ?? 1}`,
          current_xp_in_level: computed.xp_into_level ?? 0,
          xp_needed_for_next: computed.xp_for_next_level ?? 100,
          level_progress: computed.progress ?? 0,
          current_streak: computed.streak?.current ?? 0,
          longest_streak: computed.streak?.longest ?? 0,
          freezes_available: computed.streak?.freezes_available ?? 2,
          qualifying_days_count: computed.streak?.qualifying_days_count ?? 0,
          badges_count: earnedBadges.length,
          total_badges: (computed.badges || []).length || 25,
        });

        setQuests(computed.today_quests || []);
        setBadges(computed.badges || []);
        setStreakCalendar(computed.streak?.calendar || []);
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
