/**
 * FocusMate AI - Pomodoro Procedural Audio Chimes
 * Zero external audio files; pure Web Audio API synthesizer.
 */

let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!audioCtx && AudioCtx) {
    audioCtx = new AudioCtx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playSineTone(freq, durationS = 0.4, gainLevel = 0.3, delayMs = 0) {
  setTimeout(() => {
    try {
      const ctx = getAudioContext();
      if (!ctx || ctx.state !== 'running') return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      gain.gain.setValueAtTime(gainLevel, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationS);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + durationS);
    } catch {
      // Audio playback ignored
    }
  }, delayMs);
}

/**
 * Peaceful descending chime to welcome break time.
 */
export function playBreakStartChime(enabled = true) {
  if (!enabled) return;
  playSineTone(587.33, 0.6, 0.25, 0);   // D5
  playSineTone(440.0, 0.7, 0.22, 200);  // A4
  playSineTone(349.23, 0.9, 0.20, 450); // F4
}

/**
 * Bright, motivating ascending chime to enter focus mode.
 */
export function playFocusStartChime(enabled = true) {
  if (!enabled) return;
  playSineTone(440.0, 0.35, 0.22, 0);   // A4
  playSineTone(554.37, 0.4, 0.25, 150); // C#5
  playSineTone(659.25, 0.6, 0.30, 300); // E5
}
