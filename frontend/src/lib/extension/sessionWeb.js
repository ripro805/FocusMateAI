/**
 * FocusMate AI - Session Web Tracker
 * Manages web companion lifecycle inside an active study session.
 */

import { extensionBridge } from './bridge.js';

export class SessionWebTracker {
  constructor() {
    this.isActive = false;
    this.lastCategory = 'neutral';
    this.summary = null;
    this.unsubscribe = null;
    this.offtaskActive = false;
    this.onOfftaskStart = null;
    this.onOfftaskEnd = null;
  }

  async start(sessionId, allowedDomains = [], onEvents = {}) {
    this.onOfftaskStart = onEvents.onOfftaskStart || null;
    this.onOfftaskEnd = onEvents.onOfftaskEnd || null;

    const res = await extensionBridge.startSession(sessionId, allowedDomains);
    if (res.ok) {
      this.isActive = true;
      this.unsubscribe = extensionBridge.subscribe((live) => {
        if (!live) return;
        const currentCat = live.category || 'neutral';
        if (currentCat !== this.lastCategory) {
          if (currentCat === 'offtask' && !this.offtaskActive) {
            this.offtaskActive = true;
            this.onOfftaskStart?.({ category: 'offtask' });
          } else if (this.lastCategory === 'offtask' && this.offtaskActive) {
            this.offtaskActive = false;
            this.onOfftaskEnd?.();
          }
          this.lastCategory = currentCat;
        }
      });
    }
  }

  updateAppState(state) {
    if (this.isActive) {
      extensionBridge.updateAppState(state);
    }
  }

  updatePhase(phase) {
    if (this.isActive) {
      extensionBridge.updatePhase(phase);
    }
  }

  async stop() {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
    if (this.isActive) {
      this.summary = await extensionBridge.endSession();
      this.isActive = false;
      return this.summary;
    }
    return null;
  }

  getSummary() {
    return this.summary;
  }
}
