/**
 * FocusMate AI - Companion Extension Constants
 */

export const DEFAULT_EXTENSION_ID = 'focusmate-companion-id';

export const EXTENSION_STORAGE_KEY = 'fm_companion_extension_id';

export const EXTENSION_MESSAGE_TYPES = {
  PING: 'ping',
  START_SESSION: 'start_session',
  END_SESSION: 'end_session',
  UPDATE_PHASE: 'update_phase',
  UPDATE_APP_STATE: 'update_app_state',
  ALLOW_DOMAIN: 'allow_domain',
  GET_SUMMARY: 'get_summary',
  GET_TOP_DOMAINS: 'get_top_domains',
};

export const EXTENSION_CATEGORIES = {
  STUDY: 'study',
  MIXED: 'mixed',
  OFFTASK: 'offtask',
  NEUTRAL: 'neutral',
  IGNORED: 'ignored',
};

export const EXTENSION_STATUS = {
  NOT_INSTALLED: 'not_installed',
  DISCONNECTED: 'disconnected',
  CONNECTED: 'connected',
  TRACKING: 'tracking',
  PAUSED: 'paused',
};
