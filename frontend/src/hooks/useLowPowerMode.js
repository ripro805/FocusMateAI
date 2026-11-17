/**
 * FocusMate AI - useLowPowerMode Hook
 * Optimized for mobile phone desk stand setups:
 * - 10 FPS detection throttle (100ms interval)
 * - 480x360 camera capture resolution
 * - 60s idle display dimming (OLED black canvas)
 * - Battery Status API monitoring
 */

import { useState, useEffect, useRef, useCallback } from 'react';

export function useLowPowerMode(initialEnabled = false) {
  const [isLowPowerMode, setIsLowPowerMode] = useState(() => {
    try {
      const stored = localStorage.getItem('focusmate_low_power_mode');
      return stored !== null ? stored === 'true' : initialEnabled;
    } catch {
      return initialEnabled;
    }
  });

  const [isDimmed, setIsDimmed] = useState(false);
  const [batteryLevel, setBatteryLevel] = useState(null);
  const [isCharging, setIsCharging] = useState(true);
  const [showBatteryWarning, setShowBatteryWarning] = useState(false);
  const idleTimerRef = useRef(null);

  // Toggle Low-Power Mode
  const toggleLowPowerMode = useCallback((val) => {
    setIsLowPowerMode((prev) => {
      const next = typeof val === 'boolean' ? val : !prev;
      try {
        localStorage.setItem('focusmate_low_power_mode', String(next));
      } catch {}
      return next;
    });
  }, []);

  // Monitor Battery Status API if available
  useEffect(() => {
    let batteryObj = null;

    if (typeof navigator !== 'undefined' && 'getBattery' in navigator) {
      navigator.getBattery().then((battery) => {
        batteryObj = battery;

        const updateBattery = () => {
          setBatteryLevel(battery.level);
          setIsCharging(battery.charging);

          // If battery is < 20% and not charging, show suggestion once
          if (battery.level <= 0.20 && !battery.charging) {
            setShowBatteryWarning(true);
          } else {
            setShowBatteryWarning(false);
          }
        };

        updateBattery();
        battery.addEventListener('levelchange', updateBattery);
        battery.addEventListener('chargingchange', updateBattery);
      }).catch((e) => {
        console.log('[LowPower] Battery API not supported or restricted:', e);
      });
    }

    return () => {
      if (batteryObj) {
        batteryObj.removeEventListener('levelchange', () => {});
        batteryObj.removeEventListener('chargingchange', () => {});
      }
    };
  }, []);

  // 60-Second Idle Screen Dimming (OLED Blackout) when low-power mode is active
  useEffect(() => {
    if (!isLowPowerMode) {
      setIsDimmed(false);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      return;
    }

    const resetIdleTimer = () => {
      setIsDimmed(false);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(() => {
        setIsDimmed(true);
      }, 60000); // 60s idle threshold
    };

    // User interaction events reset dimming
    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, resetIdleTimer, { passive: true }));
    resetIdleTimer();

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, resetIdleTimer));
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, [isLowPowerMode]);

  // Wake screen on user click or touch
  const wakeScreen = useCallback(() => {
    setIsDimmed(false);
  }, []);

  return {
    isLowPowerMode,
    toggleLowPowerMode,
    isDimmed,
    wakeScreen,
    batteryLevel,
    isCharging,
    showBatteryWarning,
    dismissBatteryWarning: () => setShowBatteryWarning(false),
    targetFps: isLowPowerMode ? 10 : 30,
    cameraConstraints: isLowPowerMode
      ? { width: 480, height: 360, facingMode: 'user' }
      : { width: 640, height: 480, facingMode: 'user' },
  };
}
