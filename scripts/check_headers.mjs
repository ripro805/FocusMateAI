import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const vercelConfig = path.resolve(__dirname, '..', 'frontend', 'vercel.json');

console.log('[headers-check] Validating CSP and security headers configuration in vercel.json...');

if (!fs.existsSync(vercelConfig)) {
  console.error(`ERROR: vercel.json not found at ${vercelConfig}`);
  process.exit(1);
}

const config = JSON.parse(fs.readFileSync(vercelConfig, 'utf-8'));
const headers = config.headers || [];

const requiredHeaders = [
  'Content-Security-Policy',
  'X-Content-Type-Options',
  'X-Frame-Options',
  'Referrer-Policy',
  'Permissions-Policy',
];

const wildcardRule = headers.find(h => h.source === '/(.*)');
if (!wildcardRule) {
  console.error('❌ FAIL: No wildcard header rule matching /(.*) found in vercel.json.');
  process.exit(1);
}

const declaredKeys = wildcardRule.headers.map(h => h.key);
let missing = [];
for (const req of requiredHeaders) {
  if (!declaredKeys.includes(req)) {
    missing.push(req);
  }
}

if (missing.length > 0) {
  console.error(`❌ FAIL: Missing required security headers: ${missing.join(', ')}`);
  process.exit(1);
}

// Check CSP restrictions
const cspHeader = wildcardRule.headers.find(h => h.key === 'Content-Security-Policy');
if (!cspHeader.value.includes("frame-ancestors 'none'")) {
  console.error("❌ FAIL: CSP missing 'frame-ancestors none' to prevent clickjacking.");
  process.exit(1);
}

console.log('✅ All required security headers and CSP rules are properly configured!');
