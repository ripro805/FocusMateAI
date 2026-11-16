import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as authApi from '../api/auth.js';
import { refreshAccessToken, subscribeAuth, getAccessToken } from '../api/client.js';
import { getGuestSessionCount, importGuestSessions as importGuestSessionsLib } from '../lib/syncQueue.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [guestCount, setGuestCount] = useState(0);

  // Check guest sessions in local IDB
  const refreshGuestCount = useCallback(async () => {
    try {
      const count = await getGuestSessionCount();
      setGuestCount(count);
    } catch {
      setGuestCount(0);
    }
  }, []);

  // Fetch current user details
  const fetchCurrentUser = useCallback(async () => {
    try {
      const data = await authApi.getMe();
      setUser(data);
      return data;
    } catch (err) {
      setUser(null);
      return null;
    }
  }, []);

  // Silent boot: attempt cookie-based token refresh
  useEffect(() => {
    let isMounted = true;

    async function initAuth() {
      try {
        const token = await refreshAccessToken();
        if (token && isMounted) {
          await fetchCurrentUser();
        }
      } catch {
        // No valid session cookie found; stays guest
        if (isMounted) setUser(null);
      } finally {
        if (isMounted) {
          setIsLoading(false);
          refreshGuestCount();
        }
      }
    }

    initAuth();

    // Listen to token refresh or logout events
    const unsub = subscribeAuth((event) => {
      if (event === 'LOGOUT') {
        setUser(null);
        refreshGuestCount();
      }
    });

    return () => {
      isMounted = false;
      unsub();
    };
  }, [fetchCurrentUser, refreshGuestCount]);

  const login = useCallback(
    async (credentials) => {
      await authApi.login(credentials);
      const profile = await fetchCurrentUser();
      await refreshGuestCount();
      return profile;
    },
    [fetchCurrentUser, refreshGuestCount]
  );

  const register = useCallback(
    async (formData) => {
      await authApi.register(formData);
      const profile = await fetchCurrentUser();
      await refreshGuestCount();
      return profile;
    },
    [fetchCurrentUser, refreshGuestCount]
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      await refreshGuestCount();
    }
  }, [refreshGuestCount]);

  const importGuestData = useCallback(async () => {
    const imported = await importGuestSessionsLib();
    await refreshGuestCount();
    return imported;
  }, [refreshGuestCount]);

  const updateUserProfile = useCallback(
    async (updates) => {
      const updated = await authApi.updateProfile(updates);
      setUser(updated);
      return updated;
    },
    []
  );

  const updateUserSettings = useCallback(
    async (settings) => {
      const res = await authApi.updateSettings(settings);
      if (res && res.settings && user) {
        setUser((prev) => ({
          ...prev,
          profile: {
            ...prev.profile,
            settings: res.settings,
          },
        }));
      }
      return res;
    },
    [user]
  );

  const value = {
    user,
    isAuthenticated: Boolean(user),
    isLoading,
    guestCount,
    login,
    register,
    logout,
    importGuestData,
    updateUserProfile,
    updateUserSettings,
    refreshMe: fetchCurrentUser,
    refreshGuestCount,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
