/**
 * FocusMate Companion - External Messaging API
 * Protocol between FocusMate AI web application and the companion extension.
 * Never leaks domain names to the caller; only returns category seconds and aggregates.
 */

export const MESSAGE_TYPES = {
  PING: 'ping',
  START_SESSION: 'start_session',
  END_SESSION: 'end_session',
  UPDATE_PHASE: 'update_phase',
  UPDATE_APP_STATE: 'update_app_state',
  ALLOW_DOMAIN: 'allow_domain',
  GET_SUMMARY: 'get_summary',
  GET_TOP_DOMAINS: 'get_top_domains',
};

export function handleExternalMessage(engine, storage, message, sender) {
  if (!message || typeof message !== 'object') {
    return { ok: false, error: 'Invalid message structure' };
  }

  const { type, payload } = message;

  switch (type) {
    case MESSAGE_TYPES.PING:
      return {
        ok: true,
        version: '1.0.0',
        activeSession: !!engine.activeSessionId,
        paused: engine.isPaused,
        currentCategory: engine.currentCategory,
      };

    case MESSAGE_TYPES.START_SESSION: {
      const sessionId = payload?.sessionId || 'default-session';
      const allowed = payload?.allowedDomains || [];
      if (Array.isArray(allowed)) {
        allowed.forEach((d) => storage.addSessionAllowed(d));
      }
      engine.startSession(sessionId, engine.currentDomain, engine.currentCategory);
      return { ok: true, sessionId };
    }

    case MESSAGE_TYPES.END_SESSION: {
      const summary = engine.endSession();
      storage.clearSessionAllowed();
      return { ok: true, summary };
    }

    case MESSAGE_TYPES.UPDATE_PHASE: {
      const phase = payload?.phase; // 'focus' | 'break' | 'paused'
      if (phase === 'break' || phase === 'paused') {
        engine.setPause(true);
      } else {
        engine.setPause(false);
      }
      return { ok: true, paused: engine.isPaused };
    }

    case MESSAGE_TYPES.UPDATE_APP_STATE: {
      const appState = payload?.appState; // 'focused' | 'reading' | 'distracted' | 'drowsy' | 'away'
      if (appState) {
        engine.setAppState(appState);
      }
      return { ok: true };
    }

    case MESSAGE_TYPES.ALLOW_DOMAIN: {
      const domain = payload?.domain || engine.currentDomain;
      if (domain && domain !== 'neutral') {
        storage.addSessionAllowed(domain);
        engine.currentCategory = 'study';
        return { ok: true, allowedDomain: domain };
      }
      return { ok: false, error: 'Cannot allow neutral domain' };
    }

    case MESSAGE_TYPES.GET_SUMMARY: {
      return {
        ok: true,
        summary: engine.getSummary(),
        currentCategory: engine.currentCategory,
        isPaused: engine.isPaused,
      };
    }

    case MESSAGE_TYPES.GET_TOP_DOMAINS: {
      return {
        ok: true,
        topDomains: engine.getTopDomains(payload?.limit || 5),
      };
    }

    default:
      return { ok: false, error: `Unknown message type: ${type}` };
  }
}
