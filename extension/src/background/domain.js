/**
 * FocusMate Companion - Domain Extraction (eTLD+1)
 * Extracts registrable domain from URLs without sending URLs anywhere.
 * Strictly domain-level; strips all paths, queries, hashes, ports, and credentials.
 */

// Common two-part public suffixes
const MULTI_PART_SUFFIXES = new Set([
  'co.uk', 'org.uk', 'gov.uk', 'ac.uk', 'me.uk', 'net.uk',
  'com.bd', 'edu.bd', 'gov.bd', 'org.bd', 'net.bd', 'ac.bd', 'mil.bd',
  'co.in', 'net.in', 'org.in', 'gen.in', 'firm.in', 'ind.in', 'nic.in', 'ac.in', 'edu.in', 'res.in', 'gov.in',
  'com.au', 'net.au', 'org.au', 'edu.au', 'gov.au', 'asn.au', 'id.au',
  'co.nz', 'net.nz', 'org.nz', 'govt.nz', 'ac.nz', 'edu.nz',
  'co.jp', 'ne.jp', 'or.jp', 'ac.jp', 'ed.jp', 'go.jp',
  'com.br', 'net.br', 'org.br', 'gov.br', 'edu.br',
  'com.sg', 'net.sg', 'org.sg', 'gov.sg', 'edu.sg',
  'com.my', 'net.my', 'org.my', 'gov.my', 'edu.my',
  'com.pk', 'net.pk', 'org.pk', 'gov.pk', 'edu.pk',
  'co.za', 'org.za', 'gov.za', 'ac.za', 'edu.za',
  'com.ng', 'org.ng', 'gov.ng', 'edu.ng',
  'co.kr', 'ne.kr', 're.kr', 'or.kr', 'go.kr', 'ac.kr',
  'com.cn', 'net.cn', 'org.cn', 'gov.cn', 'edu.cn',
]);

const INTERNAL_SCHEMES = ['chrome:', 'chrome-extension:', 'edge:', 'about:', 'devtools:', 'view-source:', 'brave:', 'opera:'];

/**
 * Extracts eTLD+1 registrable domain from a URL or hostname.
 * @param {string} urlOrHost
 * @returns {string} Clean eTLD+1 domain (e.g. 'wikipedia.org', 'google.com.bd', 'localhost')
 */
export function extractDomain(urlOrHost) {
  if (!urlOrHost || typeof urlOrHost !== 'string') {
    return 'neutral';
  }

  const trimmed = urlOrHost.trim();
  if (!trimmed) {
    return 'neutral';
  }

  // Check for internal browser URLs
  for (const scheme of INTERNAL_SCHEMES) {
    if (trimmed.startsWith(scheme)) {
      return 'neutral';
    }
  }

  let hostname = trimmed;

  // Extract hostname if full URL was passed
  try {
    if (trimmed.includes('://')) {
      const parsed = new URL(trimmed);
      hostname = parsed.hostname;
    } else if (trimmed.includes('/')) {
      const parsed = new URL(`http://${trimmed}`);
      hostname = parsed.hostname;
    }
  } catch {
    // If URL parsing fails, extract raw string before / or :
    hostname = trimmed.split('/')[0].split('?')[0].split('#')[0];
  }

  // Strip port if present
  if (hostname.includes(':')) {
    hostname = hostname.split(':')[0];
  }

  hostname = hostname.toLowerCase().trim();

  // Remove leading/trailing dots
  hostname = hostname.replace(/^\.+|\.+$/g, '');

  if (!hostname) {
    return 'neutral';
  }

  // Handle localhost, IPs, and local domains
  if (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname)
  ) {
    return 'localhost';
  }

  const parts = hostname.split('.');
  if (parts.length <= 1) {
    return hostname;
  }

  // Check if ending matches multi-part suffix (e.g. 'com.bd' -> 2 parts)
  if (parts.length >= 3) {
    const twoPartSuffix = `${parts[parts.length - 2]}.${parts[parts.length - 1]}`;
    if (MULTI_PART_SUFFIXES.has(twoPartSuffix)) {
      // Return 3 parts (e.g. 'example.com.bd')
      return `${parts[parts.length - 3]}.${twoPartSuffix}`;
    }
  }

  // Standard single-part suffix (e.g. 'example.com')
  return `${parts[parts.length - 2]}.${parts[parts.length - 1]}`;
}
