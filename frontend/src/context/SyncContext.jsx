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

      const result = await saveSessionLocally(payload, isGuest);
      return {
        payload,
        isGuest,
        queued: result.queued,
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
