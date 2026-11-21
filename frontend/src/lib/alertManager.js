/**
 * FocusMate AI - Smart Multi-Level Alert Manager
 * 
 * Rules:
 * - Pure JavaScript class with clock injection for 100% unit testability.
 * - Progressive Escalation: Level 1 (Glow/Toast) -> Level 2 (Tone/Vibrate) -> Level 3 (Speech/Overlay).
 * - Cooldown enforcement (20s) prevents annoying spam.
 * - Initial 5-second silence period after session start.
 * - Auto-recovery: immediate quiet reset with positive recovery chime when returning to Focused.
 * - Gentle Mode: Caps alerts at Level 2, disables speech synthesis and full overlay.
 * - Web Audio API procedural sound synthesis (Zero audio asset files).
 * - Web Speech API Bengali (bn-BD / bn-IN) with English fallback.
 */

import {
  ALERT_LEVELS,
  ALERT_CONFIG,
  ATTENTION_STATES,
} from './constants.js';

/**
 * Web Audio Procedural Tone Synthesizer.
 * Generates custom synthesized sounds without any external audio asset files.
 */
class SoundEngine {
  constructor() {
    this.audioCtx = null;
    this.isUnlocked = false;
  }

  /**
   * Unlock AudioContext on user gesture (e.g., Start Session click).
   */
  unlock() {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!this.audioCtx && AudioCtx) {
        this.audioCtx = new AudioCtx();
      }
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }
      this.isUnlocked = true;
    } catch (e) {
      console.warn('[Audio] Failed to initialize AudioContext:', e);
    }
  }

  /**
   * Play a clean procedural tone with exponential gain decay.
   * @param {number} freq - Frequency in Hz
   * @param {number} durationS - Duration in seconds
   * @param {string} type - 'sine' | 'triangle' | 'square'
   * @param {number} volume - 0.0 to 1.0
   */
  playTone(freq = 440, durationS = 0.35, type = 'sine', volume = 0.5) {
    if (!this.audioCtx || this.audioCtx.state !== 'running' || volume <= 0) return;

    try {
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime);

      gain.gain.setValueAtTime(Math.min(1, volume * 0.4), this.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + durationS);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      osc.start();
      osc.stop(this.audioCtx.currentTime + durationS);
    } catch (err) {
      // Audio stream error fallback
    }
  }

  /**
   * Pleasant ascending chime on recovery to focus.
   */
  playRecoveryChime(volume = 0.4) {
    if (!this.audioCtx || volume <= 0) return;
    this.playTone(523.25, 0.18, 'sine', volume * 0.7); // C5
    setTimeout(() => this.playTone(659.25, 0.22, 'sine', volume * 0.7), 100); // E5
    setTimeout(() => this.playTone(783.99, 0.35, 'sine', volume * 0.8), 200); // G5
  }

  /**
   * Soft Level 2 warning tone.
   */
  playWarningTone(volume = 0.5) {
    if (!this.audioCtx || volume <= 0) return;
    this.playTone(440, 0.25, 'triangle', volume);
    setTimeout(() => this.playTone(392, 0.3, 'sine', volume), 150);
  }

  /**
   * Urgent Level 3 alarm pulse.
   */
  playUrgentAlarm(volume = 0.7) {
    if (!this.audioCtx || volume <= 0) return;
    this.playTone(880, 0.18, 'square', volume * 0.6);
    setTimeout(() => this.playTone(659.25, 0.18, 'square', volume * 0.6), 160);
    setTimeout(() => this.playTone(880, 0.25, 'triangle', volume * 0.8), 320);
  }
}

export class AlertManager {
  /**
   * @param {Object} [options]
   * @param {Function} [options.clock] - Timestamp generator (defaults to performance.now)
   * @param {Object} [options.soundEngine] - Sound synthesis engine
   */
  constructor(options = {}) {
    this.clock = options.clock || (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
    this.soundEngine = options.soundEngine || new SoundEngine();

    // Configuration
    this.cooldownMs = options.cooldownMs || ALERT_CONFIG.COOLDOWN_MS;
    this.initialSilenceMs = options.initialSilenceMs || ALERT_CONFIG.INITIAL_SILENCE_MS;
    this.maxLevel3Per10Min = options.maxLevel3Per10Min || ALERT_CONFIG.MAX_LEVEL_3_PER_10MIN;

    // Runtime state
    this.sessionStartTime = null;
    this.activeCondition = null; // 'drowsy' | 'distracted' | null
    this.conditionStartTime = null;
    this.currentAlertLevel = ALERT_LEVELS.NONE;
    this.lastAlertTimestamp = 0;
    this.lastAlertType = null;

    this.level3Timestamps = []; // Tracking frequency of level 3 alerts
    this.isBreakSuggested = false;

    // Settings
    this.soundEnabled = true;
    this.volume = 0.75;
    this.voiceAlerts = true;
    this.vibration = true;
    this.language = 'bn'; // 'bn' | 'en'
    this.gentleMode = false;
  }

  /**
   * Start a new alert monitoring session.
   */
  startSession() {
    this.sessionStartTime = this.clock();
    this.activeCondition = null;
    this.conditionStartTime = null;
    this.currentAlertLevel = ALERT_LEVELS.NONE;
    this.lastAlertTimestamp = 0;
    this.lastAlertType = null;
    this.level3Timestamps = [];
    this.isBreakSuggested = false;
    // Phone alert state
    this.phoneConditionStartTime = null;
    this.phoneAlertLevel = ALERT_LEVELS.NONE;
    this.lastPhoneAlertTimestamp = 0;
    this.phoneRecoveryChimePlayed = false;
    this.soundEngine.unlock();
  }

  /**
   * Stop session.
   */
  stopSession() {
    this.currentAlertLevel = ALERT_LEVELS.NONE;
    this.activeCondition = null;
    this.conditionStartTime = null;
    this.phoneConditionStartTime = null;
    this.phoneAlertLevel = ALERT_LEVELS.NONE;
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }

  /**
   * Update settings at runtime.
   */
  updateSettings(settings = {}) {
    if (settings.soundEnabled !== undefined) this.soundEnabled = !!settings.soundEnabled;
    if (settings.volume !== undefined) this.volume = settings.volume;
    if (settings.voiceAlerts !== undefined) this.voiceAlerts = !!settings.voiceAlerts;
    if (settings.vibration !== undefined) this.vibration = !!settings.vibration;
    if (settings.language !== undefined) this.language = settings.language;
    if (settings.gentleMode !== undefined) this.gentleMode = !!settings.gentleMode;
  }

  /**
   * Core decision engine called by AttentionEngine output.
   * 
   * @param {string} engineState - 'focused' | 'distracted' | 'drowsy' | 'idle'
   * @param {string[]} reasons - Explanatory reasons for the state
   * @param {string} [phoneState] - 'none' | 'visible_idle' | 'in_use'
   * @param {boolean} [phoneAllowed] - Whether phone use is currently allowed
   * @returns {Object} Active alert state to be consumed by UI overlay
   */
  update(engineState, reasons = [], phoneState = 'none', phoneAllowed = false) {
    const now = this.clock();

    // Ensure phone state is initialized (for sessions started before phone support)
    if (this.phoneConditionStartTime === undefined) {
      this.phoneConditionStartTime = null;
      this.phoneAlertLevel = ALERT_LEVELS.NONE;
      this.lastPhoneAlertTimestamp = 0;
      this.phoneRecoveryChimePlayed = false;
    }

    // 1. Initial 5-second silence period
    if (this.sessionStartTime !== null && (now - this.sessionStartTime < this.initialSilenceMs)) {
      return this._makeResult(ALERT_LEVELS.NONE, null, 'Initial warmup period');
    }

    // 2. Phone alert processing (independent ladder)
    const isPhoneInUse = phoneState === 'in_use' && !phoneAllowed && engineState !== ATTENTION_STATES.DROWSY;

    if (isPhoneInUse) {
      if (this.phoneConditionStartTime === null) {
        this.phoneConditionStartTime = now;
        this.phoneRecoveryChimePlayed = false;
      }
      const phoneDuration = (now - this.phoneConditionStartTime) / 1000;
      const phoneTimeSinceLastAlert = now - (this.lastPhoneAlertTimestamp || 0);
      const phoneCooldownMs = 60000; // 60s cooldown

      let targetPhoneLevel = ALERT_LEVELS.NONE;
      if (phoneDuration >= 45) {
        targetPhoneLevel = this.gentleMode ? ALERT_LEVELS.LEVEL_1 : ALERT_LEVELS.LEVEL_3;
      } else if (phoneDuration >= 20) {
        targetPhoneLevel = this.gentleMode ? ALERT_LEVELS.LEVEL_1 : ALERT_LEVELS.LEVEL_2;
      } else if (phoneDuration >= 6) {
        targetPhoneLevel = ALERT_LEVELS.LEVEL_1;
      }

      if (targetPhoneLevel > ALERT_LEVELS.NONE) {
        const isPhoneEscalated = targetPhoneLevel > this.phoneAlertLevel;
        const phoneCooldownPassed = phoneTimeSinceLastAlert >= phoneCooldownMs;

        if (isPhoneEscalated || (phoneCooldownPassed && targetPhoneLevel >= this.phoneAlertLevel)) {
          this.phoneAlertLevel = targetPhoneLevel;
          this.lastPhoneAlertTimestamp = now;
          this._firePhoneAlertEffects(targetPhoneLevel);
        }
      }
    } else {
      // Phone recovery
      if (this.phoneConditionStartTime !== null) {
        if (!this.phoneRecoveryChimePlayed && this.soundEnabled && this.phoneAlertLevel >= ALERT_LEVELS.LEVEL_1) {
          this.soundEngine.playRecoveryChime(this.volume * 0.6);
          this.phoneRecoveryChimePlayed = true;
        }
        this.phoneConditionStartTime = null;
        this.phoneAlertLevel = ALERT_LEVELS.NONE;
      }
    }

    // 3. Recovery Condition: student is back to FOCUSED
    if (engineState === ATTENTION_STATES.FOCUSED || engineState === ATTENTION_STATES.IDLE) {
      if (this.activeCondition !== null) {
        // User just recovered! Play subtle positive chime and reset alerts
        if (this.soundEnabled && this.currentAlertLevel >= ALERT_LEVELS.LEVEL_2) {
          this.soundEngine.playRecoveryChime(this.volume);
        }
        if (typeof window !== 'undefined' && window.speechSynthesis) {
          window.speechSynthesis.cancel();
        }
      }

      this.activeCondition = null;
      this.conditionStartTime = null;
      this.currentAlertLevel = ALERT_LEVELS.NONE;
      return this._makeResult(ALERT_LEVELS.NONE, null, null);
    }

    // 3. Problem Condition: Drowsy or Distracted
    const condition = engineState; // 'drowsy' or 'distracted'

    if (this.activeCondition !== condition) {
      // Condition just started
      this.activeCondition = condition;
      this.conditionStartTime = now;
      this.currentAlertLevel = ALERT_LEVELS.NONE;
    }

    const durationUnderCondition = (now - this.conditionStartTime) / 1000;

    // Prune level 3 timestamps older than 10 minutes
    const tenMinCutoff = now - 600000;
    this.level3Timestamps = this.level3Timestamps.filter((t) => t >= tenMinCutoff);
    if (this.level3Timestamps.length >= this.maxLevel3Per10Min) {
      this.isBreakSuggested = true;
    }

    // 4. Escalation Ladder
    let targetLevel = ALERT_LEVELS.NONE;

    if (condition === ATTENTION_STATES.DROWSY) {
      // Drowsy Escalates faster: L1 at 0.5s, L2 at 2.5s, L3 at 5.0s
      if (durationUnderCondition >= 5.0) {
        targetLevel = this.gentleMode ? ALERT_LEVELS.LEVEL_2 : ALERT_LEVELS.LEVEL_3;
      } else if (durationUnderCondition >= 2.5) {
        targetLevel = ALERT_LEVELS.LEVEL_2;
      } else if (durationUnderCondition >= 0.5) {
        targetLevel = ALERT_LEVELS.LEVEL_1;
      }
    } else if (condition === ATTENTION_STATES.DISTRACTED) {
      // Distracted is gentler: L1 at 0.5s, L2 at 3.5s, L3 at 7.0s
      if (durationUnderCondition >= 7.0) {
        targetLevel = this.gentleMode ? ALERT_LEVELS.LEVEL_2 : ALERT_LEVELS.LEVEL_3;
      } else if (durationUnderCondition >= 3.5) {
        targetLevel = ALERT_LEVELS.LEVEL_2;
      } else if (durationUnderCondition >= 0.5) {
        targetLevel = ALERT_LEVELS.LEVEL_1;
      }
    }

    // 5. Cooldown & Firing
    const isLevelEscalated = targetLevel > this.currentAlertLevel;
    const timeSinceLastAlert = now - this.lastAlertTimestamp;
    const cooldownPassed = timeSinceLastAlert >= this.cooldownMs;

    if (targetLevel > ALERT_LEVELS.NONE) {
      if (isLevelEscalated || (cooldownPassed && targetLevel >= this.currentAlertLevel)) {
        this.currentAlertLevel = targetLevel;
        this.lastAlertTimestamp = now;
        this.lastAlertType = condition;

        this._fireAlertEffects(targetLevel, condition);

        if (targetLevel === ALERT_LEVELS.LEVEL_3) {
          this.level3Timestamps.push(now);
        }
      }
    }

    const primaryReason = reasons && reasons.length > 0 ? reasons[0] : `${condition} detected`;

    return this._makeResult(this.currentAlertLevel, condition, primaryReason);
  }

  /**
   * Internal effect dispatcher (Audio, Speech, Vibration).
   */
  _fireAlertEffects(level, condition) {
    // Vibration (mobile / Android support)
    if (this.vibration && level >= ALERT_LEVELS.LEVEL_2 && typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        if (level === ALERT_LEVELS.LEVEL_3) {
          navigator.vibrate([250, 100, 250, 100, 400]);
        } else {
          navigator.vibrate([150, 100, 150]);
        }
      } catch (e) {}
    }

    // Sound synthesis
    if (this.soundEnabled && this.soundEngine && this.volume > 0) {
      if (level === ALERT_LEVELS.LEVEL_2) {
        this.soundEngine.playWarningTone(this.volume);
      } else if (level === ALERT_LEVELS.LEVEL_3 && !this.gentleMode) {
        this.soundEngine.playUrgentAlarm(this.volume);
      }
    }

    // Speech synthesis (Level 3 only, unless Gentle Mode is active)
    if (level === ALERT_LEVELS.LEVEL_3 && this.voiceAlerts && !this.gentleMode && typeof window !== 'undefined' && window.speechSynthesis) {
      this._speakAlert(condition);
    }

    // Background tab Web Notification
    if (typeof document !== 'undefined' && document.hidden && typeof Notification !== 'undefined') {
      if (Notification.permission === 'granted') {
        const title = condition === ATTENTION_STATES.DROWSY ? 'FocusMate AI: Drowsiness Alert!' : 'FocusMate AI: Focus Alert!';
        const body = condition === ATTENTION_STATES.DROWSY
          ? 'You seem tired. Take a 1-minute water break to stay alert.'
          : 'Refocus your attention on your studies.';
        try {
          new Notification(title, { body, icon: '/favicon.ico' });
        } catch (e) {}
      }
    }
  }

  /**
   * Voice alert using Web Speech API with Bengali preference.
   */
  _speakAlert(condition) {
    try {
      window.speechSynthesis.cancel();

      let text = '';
      if (this.language === 'bn') {
        text = condition === ATTENTION_STATES.DROWSY
          ? 'ঘুম পাচ্ছে? এক মিনিট বিরতি নাও।'
          : 'মনোযোগ ফিরিয়ে আনো।';
      } else {
        text = condition === ATTENTION_STATES.DROWSY
          ? 'Feeling sleepy? Take a quick one minute break.'
          : 'Bring your focus back to the screen.';
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.volume = Math.min(1, this.volume * 1.2);
      utterance.rate = 1.0;

      // Select Bengali voice if available
      const voices = window.speechSynthesis.getVoices() || [];
      const bnVoice = voices.find((v) => v.lang.includes('bn') || v.lang.includes('BN'));
      if (bnVoice && this.language === 'bn') {
        utterance.voice = bnVoice;
        utterance.lang = 'bn-BD';
      } else if (this.language === 'bn' && !bnVoice) {
        // Fallback to English speech if Bengali voice is not installed on OS
        utterance.text = condition === ATTENTION_STATES.DROWSY
          ? 'Feeling sleepy? Take a quick break.'
          : 'Please bring your attention back.';
        utterance.lang = 'en-US';
      }

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      // Speech synthesis error fallback
    }
  }

  _makeResult(level, condition, message) {
    return {
      level,
      condition,
      message,
      isBreakSuggested: this.isBreakSuggested,
      isGentle: this.gentleMode,
    };
  }
}
