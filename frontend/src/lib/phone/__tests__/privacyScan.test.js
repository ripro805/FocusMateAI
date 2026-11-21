import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Phone Detection Privacy Guard (Static Scan)', () => {
  const phoneLibDir = path.resolve(__dirname, '..');

  it('ensures no files in src/lib/phone touch network, storage, or image serialization APIs', () => {
    const files = fs.readdirSync(phoneLibDir).filter((f) => f.endsWith('.js'));
    expect(files.length).toBeGreaterThan(0);

    const forbiddenTokens = [
      'fetch(',
      'XMLHttpRequest',
      'localStorage',
      'IndexedDB',
      'indexedDB',
      'toDataURL',
      'toBlob',
      'createObjectURL',
    ];

    for (const file of files) {
      const fullPath = path.join(phoneLibDir, file);
      const content = fs.readFileSync(fullPath, 'utf8');

      for (const token of forbiddenTokens) {
        const containsForbidden = content.includes(token);
        expect(
          containsForbidden,
          `Privacy Violation: "${token}" found in ${file}. Phone detector must never store or transmit video/image data!`
        ).toBe(false);
      }
    }
  });
});
