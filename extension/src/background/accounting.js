/**
 * FocusMate Companion - Web Accounting Engine
 * Tracks time per category with strict interval bounds and gap clamping.
 */

export class WebAccountingEngine {
  constructor() {
    this.reset();
  }

  reset() {
    this.activeSessionId = null;
    this.sessionStartTime = null;
    this.lastTickTime = null;
    this.currentDomain = 'neutral';
    this.currentCategory = 'neutral';
    this.isAudible = false;
    this.isWindowFocused = true;
    this.isIdle = false;
    this.isPaused = false;
    this.appState = 'focused'; // Last reported state from FocusMate app ('focused'|'reading'|'distracted'|'drowsy'|'away')

    // Cumulative session metrics
    this.seconds = {
      tracking_active: 0,
      study: 0,
      mixed: 0,
      offtask: 0,
      neutral: 0,
      outside: 0,
      hidden_distraction: 0,
      allowed: 0,
    };

    this.tabSwitches = 0;
    this.offtaskEpisodes = 0;
    this.nudgesShown = 0;
    this.nudgesDismissed = 0;
    this.offtaskEpisodeActive = false;
    this.currentOfftaskSeconds = 0;

    // Per-domain second counters for local popup/options (never sent to server)
    this.domainSeconds = {};
  }

  startSession(sessionId, initialDomain = 'neutral', initialCategory = 'neutral') {
    this.reset();
    this.activeSessionId = sessionId;
    this.sessionStartTime = Date.now();
    this.lastTickTime = Date.now();
    this.currentDomain = initialDomain;
    this.currentCategory = initialCategory;
    if (initialCategory === 'offtask') {
      this.offtaskEpisodes = 1;
      this.offtaskEpisodeActive = true;
    }
  }

  endSession() {
    const summary = this.getSummary();
    this.activeSessionId = null;
    return summary;
  }

  onTabSwitch(newDomain, newCategory, isAudible = false) {
    if (!this.activeSessionId) return;

    if (newDomain !== this.currentDomain) {
      this.tabSwitches += 1;
    }

    this.currentDomain = newDomain;
    this.currentCategory = newCategory;
    this.isAudible = isAudible;

    if (newCategory === 'offtask') {
      if (!this.offtaskEpisodeActive) {
        this.offtaskEpisodes += 1;
        this.offtaskEpisodeActive = true;
      }
    } else {
      this.offtaskEpisodeActive = false;
      this.currentOfftaskSeconds = 0;
    }
  }

  setWindowFocus(focused) {
    this.isWindowFocused = focused;
  }

  setIdleState(isIdle) {
    this.isIdle = isIdle;
  }

  setPause(paused) {
    this.isPaused = paused;
  }

  setAppState(state) {
    this.appState = state;
  }

  tick(now = Date.now()) {
    if (!this.activeSessionId || this.isPaused) {
      this.lastTickTime = now;
      return null;
    }

    if (!this.lastTickTime) {
      this.lastTickTime = now;
      return null;
    }

    const elapsedMs = now - this.lastTickTime;
    this.lastTickTime = now;

    // Clamp elapsed delta to max 5s (protects against laptop sleep / suspend jumps)
    const deltaSeconds = Math.max(0, Math.min(5, Math.round(elapsedMs / 1000)));
    if (deltaSeconds <= 0) {
      return null;
    }

    this.seconds.tracking_active += deltaSeconds;

    // If user is idle or locked, count as outside
    if (this.isIdle || !this.isWindowFocused) {
      this.seconds.outside += deltaSeconds;
      return { category: 'outside', deltaSeconds, domain: this.currentDomain };
    }

    // Account by current category
    const cat = this.currentCategory;
    if (cat === 'study') {
      this.seconds.study += deltaSeconds;
    } else if (cat === 'mixed') {
      this.seconds.mixed += deltaSeconds;
    } else if (cat === 'offtask') {
      this.seconds.offtask += deltaSeconds;
      this.currentOfftaskSeconds += deltaSeconds;

      // Detect Hidden Distraction: camera reports attentive (reading or focused) while user is browsing off-task
      if (this.appState === 'reading' || this.appState === 'focused') {
        this.seconds.hidden_distraction += deltaSeconds;
      }
    } else if (cat === 'allowed') {
      this.seconds.allowed += deltaSeconds;
    } else {
      this.seconds.neutral += deltaSeconds;
    }

    // Accumulate domain-level seconds locally
    if (this.currentDomain && this.currentDomain !== 'neutral') {
      this.domainSeconds[this.currentDomain] = (this.domainSeconds[this.currentDomain] || 0) + deltaSeconds;
    }

    return {
      category: cat,
      deltaSeconds,
      domain: this.currentDomain,
      currentOfftaskSeconds: this.currentOfftaskSeconds,
    };
  }

  getSummary() {
    return {
      web_tracking_active_seconds: this.seconds.tracking_active,
      web_study_seconds: this.seconds.study,
      web_mixed_seconds: this.seconds.mixed,
      web_offtask_seconds: this.seconds.offtask,
      web_neutral_seconds: this.seconds.neutral,
      web_outside_seconds: this.seconds.outside,
      web_hidden_distraction_seconds: this.seconds.hidden_distraction,
      web_allowed_seconds: this.seconds.allowed,
      web_tab_switches: Math.min(5000, this.tabSwitches),
      web_offtask_episodes: Math.min(500, this.offtaskEpisodes),
      web_nudges_shown: Math.min(1000, this.nudgesShown),
      web_nudges_dismissed: Math.min(1000, this.nudgesDismissed),
      web_counted_as_distracted: this.seconds.offtask > 0,
      extension_version: '1.0.0',
    };
  }

  getTopDomains(limit = 5) {
    return Object.entries(this.domainSeconds)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([domain, seconds]) => ({ domain, seconds }));
  }
}
