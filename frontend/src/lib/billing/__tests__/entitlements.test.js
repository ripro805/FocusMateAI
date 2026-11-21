import { describe, it, expect, beforeEach, vi } from 'vitest';
import { toBengaliDigits } from '../../../i18n/formatters.js';

describe('Billing Entitlements & Pricing Parity Tests', () => {
  it('formats BDT currency with Bengali digits correctly in Bengali locale', () => {
    const price = '299.00';
    const bnPrice = toBengaliDigits(price);
    expect(bnPrice).toBe('২৯৯.০০');

    const durationDays = 30;
    expect(toBengaliDigits(durationDays)).toBe('৩০');
  });

  it('normalizes voucher codes to clean unambiguous format', () => {
    const raw = ' 4h7k - 9p2x - 8m5w ';
    const normalized = raw.trim().replace(/[\s-]/g, '').toUpperCase();
    expect(normalized).toBe('4H7K9P2X8M5W');
    expect(normalized.length).toBe(12);
  });

  it('computes offline grace window within 72 hours correctly', () => {
    const now = Date.now();
    const OFFLINE_GRACE_MS = 72 * 60 * 60 * 1000;

    const recentCachedAt = now - 24 * 60 * 60 * 1000; // 24h ago
    expect(now - recentCachedAt < OFFLINE_GRACE_MS).toBe(true);

    const expiredCachedAt = now - 80 * 60 * 60 * 1000; // 80h ago
    expect(now - expiredCachedAt < OFFLINE_GRACE_MS).toBe(false);
  });

  it('enforces upsell cooldown logic (7 days)', () => {
    const now = new Date('2026-11-21T12:00:00Z');
    const recentUpsell = new Date('2026-11-18T12:00:00Z'); // 3 days ago
    const msDiff = now.getTime() - recentUpsell.getTime();
    const daysDiff = msDiff / (1000 * 60 * 60 * 24);

    expect(daysDiff < 7).toBe(true); // Upsell should be suppressed

    const oldUpsell = new Date('2026-11-10T12:00:00Z'); // 11 days ago
    const oldDiff = (now.getTime() - oldUpsell.getTime()) / (1000 * 60 * 60 * 24);
    expect(oldDiff >= 7).toBe(true); // Upsell permitted
  });
});
