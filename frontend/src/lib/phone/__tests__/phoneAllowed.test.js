import { describe, it, expect, beforeEach } from 'vitest';
import { PhoneAllowed } from '../phoneAllowed.js';

describe('PhoneAllowed', () => {
  let allowed;
  let mockTime;

  beforeEach(() => {
    mockTime = 100000;
    allowed = new PhoneAllowed({ clock: () => mockTime });
  });

  it('starts off by default', () => {
    expect(allowed.isAllowed).toBe(false);
    expect(allowed.mode).toBe('off');
  });

  it('activates 5min mode and reports allowed until expiry', () => {
    allowed.setMode('5min', mockTime);
    expect(allowed.isAllowed).toBe(true);
    expect(allowed.mode).toBe('5min');

    // 4 minutes later: still allowed
    mockTime += 4 * 60 * 1000;
    expect(allowed.isAllowed).toBe(true);
    expect(allowed.checkExpiry(mockTime)).toBeNull();

    // 5 minutes later: expired
    mockTime += 1.5 * 60 * 1000;
    expect(allowed.isAllowed).toBe(false);
    const expiry = allowed.checkExpiry(mockTime);
    expect(expiry).not.toBeNull();
    expect(expiry.type).toBe('expired');
  });

  it('activates until_end mode and stays allowed indefinitely', () => {
    allowed.setMode('until_end', mockTime);
    expect(allowed.isAllowed).toBe(true);

    mockTime += 2 * 3600 * 1000; // 2 hours
    expect(allowed.isAllowed).toBe(true);
    expect(allowed.checkExpiry(mockTime)).toBeNull();
  });

  it('rejects invalid mode', () => {
    expect(() => allowed.setMode('invalid_mode')).toThrow();
  });
});
