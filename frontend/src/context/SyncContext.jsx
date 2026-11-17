import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  subscribeSyncStatus,
  triggerSync,
  saveSessionLocally,
  deleteLocalSession,
  getGuestSessions,
} from '../lib/syncQueue.js';
import { buildSessionPayload } from '../lib/payloadBuilder.js';
import * as sessionsApi from '../api/sessions.js';
import { useAuth } from './AuthContext.jsx';
import { computeGamificationState, diffState } from '../lib/gamification/index.js';

const SyncContext = createContext(null);

export function SyncProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [syncState, setSyncState] = useState({
    isSyncing: false,
    pendingCount: 0,
    guestCount: 0,
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
  });

  useEffect(() => {
    const unsub = subscribeSyncStatus((status) => {
      setSyncState(status);
    });
    return () => unsub();
  }, []);

  const triggerManualSync = useCallback(async () => {
    if (isAuthenticated) {
      await triggerSync();
    }
  }, [isAuthenticated]);

  const saveCompletedSession = useCallback(
    async (recorderData, options = {}) => {
      const isGuest = !isAuthenticated;
      const payload = buildSessionPayload(recorderData, options);

      let rewards = null;
      if (isGuest) {
        // Pure client rewards calculation with 100% parity
        const prevSessions = (await getGuestSessions()) || [];
        const prevState = computeGamificationState(prevSessions, {
          userId: 'guest',
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Dhaka',
          dailyGoalMinutes: 120,
        });

        const nextSessions = [...prevSessions, payload];
        const nextState = computeGamificationState(nextSessions, {
          userId: 'guest',
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Dhaka',
          dailyGoalMinutes: 120,
        });

        rewards = diffState(prevState, nextState);
      }

      const result = await saveSessionLocally(payload, isGuest);

      if (isAuthenticated) {
        try {
          const directRes = await sessionsApi.createSession(payload);
          rewards = directRes?.rewards || null;
          await deleteLocalSession(payload.client_id);
        } catch {
          // If offline or request fails, session remains safely queued in IndexedDB
        }
      }

      return {
        payload: {
          ...payload,
          rewards,
        },
        isGuest,
        queued: result.queued,
        rewards,
      };
    },
    [isAuthenticated]
  );

  const removeSession = useCallback(
    async (sessionId, isGuest = false) => {
      if (isGuest) {
        await deleteLocalSession(sessionId);
      } else {
        try {
          await sessionsApi.deleteSession(sessionId);
        } catch (e) {
          console.warn('[SyncContext] Remote delete error:', e);
        }
        await deleteLocalSession(sessionId);
      }
    },
    []
  );

  const value = {
    ...syncState,
    triggerSync: triggerManualSync,
    saveCompletedSession,
    removeSession,
    getGuestSessions,
  };

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync() {
  const context = useContext(SyncContext);
  if (!context) {
    throw new Error('useSync must be used within a SyncProvider');
  }
  return context;
}
