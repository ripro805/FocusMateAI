import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  THEMES,
  DEFAULT_THEME_ID,
  THEME_STORAGE_KEY,
  getThemeById,
  isThemeAllowed,
  resolveEffectiveTheme,
} from '../lib/themes/themeConfig';
import { useEntitlements } from '../hooks/useEntitlements';
import { useAuth } from './AuthContext';

const ThemeContext = createContext(null);

function loadStoredTheme() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) || DEFAULT_THEME_ID;
  } catch {
    return DEFAULT_THEME_ID;
  }
}

export function ThemeProvider({ children }) {
  const { hasFeature } = useEntitlements();
  const { isAuthenticated, user, updateUserProfile } = useAuth();
  const hasCosmeticThemes = hasFeature('cosmetic_themes');

  const [requestedTheme, setRequestedTheme] = useState(() => {
    const profileTheme = user?.profile?.settings?.theme;
    return profileTheme || loadStoredTheme();
  });

  const activeTheme = resolveEffectiveTheme(requestedTheme, hasCosmeticThemes);
  const activeThemeConfig = getThemeById(activeTheme);

  // Sync from user profile when authenticated user loads
  useEffect(() => {
    const profileTheme = user?.profile?.settings?.theme;
    if (profileTheme) {
      setRequestedTheme(profileTheme);
    }
  }, [user?.profile?.settings?.theme]);

  // Apply data-theme attribute to <html> without page reload
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', activeTheme);
      document.documentElement.style.colorScheme = activeThemeConfig.isLight ? 'light' : 'dark';
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, activeTheme);
    } catch {
      // ignore
    }
  }, [activeTheme, activeThemeConfig.isLight]);

  const setTheme = useCallback(
    async (themeId) => {
      if (!isThemeAllowed(themeId, hasCosmeticThemes)) {
        return { ok: false, reason: 'entitlement_required' };
      }
      setRequestedTheme(themeId);
      if (isAuthenticated && updateUserProfile) {
        try {
          const current = user?.profile?.settings || {};
          await updateUserProfile({
            settings: { ...current, theme: themeId },
          });
        } catch {
          // Local storage still preserves theme
        }
      }
      return { ok: true };
    },
    [hasCosmeticThemes, isAuthenticated, updateUserProfile, user?.profile?.settings]
  );

  return (
    <ThemeContext.Provider
      value={{
        themes: THEMES,
        activeTheme,
        activeThemeConfig,
        hasCosmeticThemes,
        setTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
