import { describe, it, expect, beforeEach } from 'vitest';
import {
  saveSessionLocally,
  getPendingQueueCount,
  getGuestSessionCount,
  getGuestSessions,
  importGuestSessions,
  deleteLocalSession,
} from '../syncQueue.js';
import { idbClear, STORES } from '../idb.js';

describe('syncQueue & local session storage', () => {
  beforeEach(async () => {
    await idbClear(STORES.QUEUE);
    await idbClear(STORES.GUEST_SESSIONS);
  });

  it('saves session locally in guest store when isGuest is true', async () => {
    const session = {
      client_id: '11111111-1111-4111-a111-111111111111',
      duration_seconds: 120,
      focused_seconds: 100,
    };

    const res = await saveSessionLocally(session, true);
    expect(res.guest).toBe(true);

    const guestCount = await getGuestSessionCount();
    expect(guestCount).toBe(1);

    const queueCount = await getPendingQueueCount();
    expect(queueCount).toBe(0);

    const guestSessions = await getGuestSessions();
    expect(guestSessions[0].client_id).toBe(session.client_id);
  });

  it('migrates guest sessions into sync queue upon importGuestSessions', async () => {
    const s1 = { client_id: 'aaaa-1111', duration_seconds: 60 };
    const s2 = { client_id: 'bbbb-2222', duration_seconds: 180 };

    await saveSessionLocally(s1, true);
    await saveSessionLocally(s2, true);

    expect(await getGuestSessionCount()).toBe(2);
    expect(await getPendingQueueCount()).toBe(0);

    const imported = await importGuestSessions();
    expect(imported).toBe(2);

    expect(await getGuestSessionCount()).toBe(0);
    expect(await getPendingQueueCount()).toBe(2);
  });

  it('deletes session from local store', async () => {
    const s1 = { client_id: 'del-123', duration_seconds: 60 };
    await saveSessionLocally(s1, true);

    expect(await getGuestSessionCount()).toBe(1);
    await deleteLocalSession('del-123');
    expect(await getGuestSessionCount()).toBe(0);
  });
});
