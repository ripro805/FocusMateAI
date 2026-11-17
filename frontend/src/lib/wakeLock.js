/**
 * FocusMate AI - Screen Wake Lock Wrapper
 * Prevents screen from dimming/sleeping during active focus blocks.
 * Safely releases on breaks, idle, or background tab.
 */

let wakeLockSentinel = null;

export async function requestWakeLock() {
  if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
    return false;
  }
  try {
    if (wakeLockSentinel !== null) {
      return true;
    }
    wakeLockSentinel = await navigator.wakeLock.request('screen');
    wakeLockSentinel.addEventListener('release', () => {
      wakeLockSentinel = null;
    });
    return true;
  } catch (err) {
    // Silently handle low-battery or permission denial
    wakeLockSentinel = null;
    return false;
  }
}

export async function releaseWakeLock() {
  if (wakeLockSentinel !== null) {
    try {
      await wakeLockSentinel.release();
    } catch (err) {
      // Ignore release errors
    } finally {
      wakeLockSentinel = null;
    }
  }
}
