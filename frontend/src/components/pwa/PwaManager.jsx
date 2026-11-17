/**
 * FocusMate AI - PWA Manager Component
 * Handles custom install prompt and update deferral during active study sessions.
 * Never interrupts a student while studying!
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useT } from '../../i18n/I18nContext.jsx';

export default function PwaManager({ isSessionActive = false }) {
  const t = useT();
  const [installPrompt, setInstallPrompt] = useState(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);
  const [deferredUpdate, setDeferredUpdate] = useState(false);

  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(r) {
      console.log('[PWA] Service Worker registered:', r);
    },
    onRegisterError(error) {
      console.warn('[PWA] Service Worker registration failed:', error);
    },
  });

  // Listen for native install prompt
  useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
      // Check if user already dismissed install banner
      const dismissed = localStorage.getItem('focusmate_pwa_dismissed');
      if (!dismissed) {
        setShowInstallBanner(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  // Update deferral: if an active session is ongoing, hold update banner until session ends
  useEffect(() => {
    if (needRefresh) {
      if (isSessionActive) {
        console.log('[PWA] Active study session detected. Deferring SW update banner until session ends.');
        setDeferredUpdate(true);
      } else {
        setDeferredUpdate(false);
      }
    }
  }, [needRefresh, isSessionActive]);

  const handleInstallClick = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    console.log('[PWA] User response to install prompt:', outcome);
    setInstallPrompt(null);
    setShowInstallBanner(false);
  };

  const handleDismissInstall = () => {
    setShowInstallBanner(false);
    try {
      localStorage.setItem('focusmate_pwa_dismissed', 'true');
    } catch {}
  };

  const handleApplyUpdate = () => {
    updateServiceWorker(true);
  };

  const shouldShowUpdateBanner = needRefresh && !isSessionActive;

  return (
    <>
      {/* Update Available Banner (Deferred during study sessions) */}
      {shouldShowUpdateBanner && (
        <div className="fixed bottom-4 left-4 z-50 max-w-sm p-4 rounded-xl cyber-glass border border-cyan-500/30 shadow-2xl bg-slate-900/95 text-slate-100 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-cyan-400 font-semibold text-sm">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            {t('common.pwa_update_available')}
          </div>
          <p className="text-xs text-slate-300">
            {t('common.pwa_update_desc')}
          </p>
          <div className="flex items-center gap-2 mt-1">
            <button
              onClick={handleApplyUpdate}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:brightness-110 shadow-md"
            >
              {t('common.update_now')}
            </button>
            <button
              onClick={() => setNeedRefresh(false)}
              className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-slate-200"
            >
              {t('common.later')}
            </button>
          </div>
        </div>
      )}

      {/* Custom Install App Prompt */}
      {showInstallBanner && !isSessionActive && (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm p-4 rounded-xl cyber-glass border border-emerald-500/30 shadow-2xl bg-slate-900/95 text-slate-100 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
              <span className="text-base">📱</span>
              {t('common.pwa_install')}
            </div>
            <button
              onClick={handleDismissInstall}
              className="text-slate-400 hover:text-slate-200 text-sm"
            >
              ✕
            </button>
          </div>
          <p className="text-xs text-slate-300">
            {t('common.pwa_install_desc')}
          </p>
          <div className="flex items-center gap-2 mt-1">
            <button
              onClick={handleInstallClick}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-emerald-500 to-teal-600 text-white hover:brightness-110 shadow-md"
            >
              {t('common.pwa_install')}
            </button>
            <button
              onClick={handleDismissInstall}
              className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-slate-200"
            >
              {t('common.later')}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
