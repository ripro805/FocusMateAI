/**
 * FocusMate AI - I18n React Context & useT Hook
 */

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { t as translate, formatNumber as fmtNum, formatDuration as fmtDur, formatDate as fmtDate, formatTime as fmtTime } from './index.js';

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [locale, setLocaleState] = useState(() => {
    try {
      return localStorage.getItem('focusmate_locale') || 'bn';
    } catch {
      return 'bn';
    }
  });

  const [useBengaliDigits, setBengaliDigitsState] = useState(() => {
    try {
      const stored = localStorage.getItem('focusmate_bn_digits');
      return stored !== null ? stored === 'true' : true;
    } catch {
      return true;
    }
  });

  const setLocale = useCallback((newLocale) => {
    setLocaleState(newLocale);
    try {
      localStorage.setItem('focusmate_locale', newLocale);
      // Auto-toggle bengali digits if language changes
      if (newLocale === 'en') {
        setBengaliDigitsState(false);
        localStorage.setItem('focusmate_bn_digits', 'false');
      } else {
        setBengaliDigitsState(true);
        localStorage.setItem('focusmate_bn_digits', 'true');
      }
    } catch (e) {
      console.warn('Could not persist locale to localStorage', e);
    }
  }, []);

  const setUseBengaliDigits = useCallback((enabled) => {
    setBengaliDigitsState(enabled);
    try {
      localStorage.setItem('focusmate_bn_digits', String(enabled));
    } catch (e) {
      console.warn('Could not persist bengali digits preference', e);
    }
  }, []);

  // Sync with HTML lang attribute
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
  }, [locale]);

  const t = useCallback((key, params) => {
    return translate(key, params, locale, useBengaliDigits);
  }, [locale, useBengaliDigits]);

  const formatNumber = useCallback((num, opts) => {
    return fmtNum(num, { locale: locale === 'bn' ? 'bn-BD' : 'en-US', useBengaliDigits, ...opts });
  }, [locale, useBengaliDigits]);

  const formatDuration = useCallback((secs, opts) => {
    return fmtDur(secs, { locale, useBengaliDigits, ...opts });
  }, [locale, useBengaliDigits]);

  const formatDate = useCallback((d, opts) => {
    return fmtDate(d, { locale: locale === 'bn' ? 'bn-BD' : 'en-US', useBengaliDigits, ...opts });
  }, [locale, useBengaliDigits]);

  const formatTime = useCallback((d, opts) => {
    return fmtTime(d, { useBengaliDigits, ...opts });
  }, [useBengaliDigits]);

  const value = useMemo(() => ({
    locale,
    setLocale,
    lang: locale,
    setLang: setLocale,
    useBengaliDigits,
    setUseBengaliDigits,
    t,
    formatNumber,
    formatDuration,
    formatDate,
    formatTime,
  }), [locale, setLocale, useBengaliDigits, setUseBengaliDigits, t, formatNumber, formatDuration, formatDate, formatTime]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    // Provide safe standalone fallback if used outside provider
    return {
      locale: 'bn',
      setLocale: () => {},
      useBengaliDigits: true,
      setUseBengaliDigits: () => {},
      t: (key, params) => translate(key, params, 'bn', true),
      formatNumber: (n, o) => fmtNum(n, { locale: 'bn-BD', useBengaliDigits: true, ...o }),
      formatDuration: (s, o) => fmtDur(s, { locale: 'bn', useBengaliDigits: true, ...o }),
      formatDate: (d, o) => fmtDate(d, { locale: 'bn-BD', useBengaliDigits: true, ...o }),
      formatTime: (d, o) => fmtTime(d, { useBengaliDigits: true, ...o }),
    };
  }
  return context;
}

export function useT() {
  const { t } = useI18n();
  return t;
}
