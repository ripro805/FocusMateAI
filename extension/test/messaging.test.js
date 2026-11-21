import { describe, it, expect, beforeEach } from 'vitest';
import { WebAccountingEngine } from '../src/background/accounting.js';
import { StorageManager } from '../src/background/storage.js';
import { handleExternalMessage, MESSAGE_TYPES } from '../src/background/messaging.js';

class MockStorage {
  constructor() {
    this.store = {};
  }
  async get(k) { return this.store[k]; }
  async set(obj) { Object.assign(this.store, obj); }
  async clear() { this.store = {}; }
}

describe('External Messaging Protocol', () => {
  let engine;
  let storage;

  beforeEach(() => {
    engine = new WebAccountingEngine();
    storage = new StorageManager(new MockStorage());
  });

  it('handles ping handshake', () => {
    const res = handleExternalMessage(engine, storage, { type: MESSAGE_TYPES.PING });
    expect(res.ok).toBe(true);
    expect(res.version).toBe('1.0.0');
    expect(res.activeSession).toBe(false);
  });

  it('handles start and end session returning aggregates without domain names', () => {
    handleExternalMessage(engine, storage, {
      type: MESSAGE_TYPES.START_SESSION,
      payload: { sessionId: 'test-123', allowedDomains: ['github.com'] },
    });
    expect(engine.activeSessionId).toBe('test-123');

    const endRes = handleExternalMessage(engine, storage, { type: MESSAGE_TYPES.END_SESSION });
    expect(endRes.ok).toBe(true);
    expect(endRes.summary).toBeDefined();

    // Verify ZERO domain names or URLs leaked in summary
    const summaryKeys = Object.keys(endRes.summary);
    expect(summaryKeys).not.toContain('domain');
    expect(summaryKeys).not.toContain('domains');
    expect(summaryKeys).not.toContain('url');
    expect(summaryKeys).not.toContain('urls');
    expect(endRes.summary.extension_version).toBe('1.0.0');
  });

  it('handles phase updates (break / paused)', () => {
    handleExternalMessage(engine, storage, {
      type: MESSAGE_TYPES.UPDATE_PHASE,
      payload: { phase: 'break' },
    });
    expect(engine.isPaused).toBe(true);

    handleExternalMessage(engine, storage, {
      type: MESSAGE_TYPES.UPDATE_PHASE,
      payload: { phase: 'focus' },
    });
    expect(engine.isPaused).toBe(false);
  });
});
