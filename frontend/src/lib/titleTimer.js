/**
 * FocusMate AI - Dynamic Document Title Timer
 * Displays countdown timer and phase emoji in browser tab.
 */

let originalTitle = 'FocusMate AI';

export function setOriginalTitle(title) {
  originalTitle = title;
}

export function updateTitleTimer(remainingSeconds, phaseOrEmoji = 'focus', label = '') {
  if (typeof document === 'undefined') return;

  if (remainingSeconds <= 0 || phaseOrEmoji === 'idle') {
    document.title = originalTitle;
    return;
  }

  const m = Math.floor(remainingSeconds / 60);
  const s = remainingSeconds % 60;
  const timeStr = `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;

  if (label) {
    document.title = `${phaseOrEmoji} ${timeStr} | ${label} • FocusMate AI`;
  } else if (phaseOrEmoji === 'focus') {
    document.title = `(${timeStr}) 🎯 FocusMate AI`;
  } else if (phaseOrEmoji === 'short_break' || phaseOrEmoji === 'long_break') {
    document.title = `(${timeStr}) 🌿 Break • FocusMate AI`;
  } else {
    document.title = `(${timeStr}) FocusMate AI`;
  }
}

export function resetTitleTimer() {
  if (typeof document !== 'undefined') {
    document.title = originalTitle;
  }
}

export const restoreTitleTimer = resetTitleTimer;
