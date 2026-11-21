import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

/**
 * STRICT PRIVACY REQUIREMENT: ZERO NETWORK SCAN TEST
 * Guarantees that the extension source code contains ZERO outbound network calls.
 * No fetch, no XMLHttpRequest, no WebSocket, no navigator.sendBeacon, no axios.
 */
describe('Zero Network Outbound Scan Test', () => {
  const FORBIDDEN_NETWORK_PATTERNS = [
    /\bfetch\s*\(/,
    /\bXMLHttpRequest\b/,
    /\bWebSocket\s*\(/,
    /\bnavigator\.sendBeacon\s*\(/,
    /\baxios\b/,
    /\bhttp\.request\b/,
    /\bhttps\.request\b/,
  ];

  function getAllFiles(dir, fileList = []) {
    if (!fs.existsSync(dir)) return fileList;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        getAllFiles(fullPath, fileList);
      } else if (entry.name.endsWith('.js') || entry.name.endsWith('.html')) {
        fileList.push(fullPath);
      }
    }
    return fileList;
  }

  it('proves zero network calls exist anywhere in extension/src', () => {
    const srcDir = path.resolve(__dirname, '../src');
    const files = getAllFiles(srcDir);
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf-8');
      for (const pattern of FORBIDDEN_NETWORK_PATTERNS) {
        const match = content.match(pattern);
        expect(
          match,
          `FORBIDDEN NETWORK API DETECTED: "${pattern}" found in ${path.relative(srcDir, file)}!`
        ).toBeNull();
      }
    }
  });

  it('verifies manifest has CSP connect-src none', () => {
    const manifestPath = path.resolve(__dirname, '../manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    const csp = manifest.content_security_policy?.extension_pages || '';
    expect(csp).toContain("connect-src 'none'");
    expect(manifest.permissions).not.toContain('http://*/*');
    expect(manifest.permissions).not.toContain('https://*/*');
    expect(manifest.incognito).toBe('not_allowed');
  });
});
