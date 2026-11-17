/**
 * FocusMate AI - i18n Audit Script
 * Verifies key parity between Bengali and English locale files,
 * validates placeholder consistency, and checks for empty strings.
 * Exits with code 0 on pass, 1 on fail.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const bnPath = path.join(rootDir, 'src', 'i18n', 'locales', 'bn.json');
const enPath = path.join(rootDir, 'src', 'i18n', 'locales', 'en.json');

function flattenObject(obj, prefix = '') {
  let result = {};
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(result, flattenObject(value, fullKey));
    } else {
      result[fullKey] = value;
    }
  }
  return result;
}

function extractPlaceholders(text) {
  if (typeof text !== 'string') return [];
  const matches = text.match(/\{([a-zA-Z0-9_]+)[^}]*\}/g) || [];
  return matches.map((m) => m.replace(/\{([a-zA-Z0-9_]+).*/, '$1')).sort();
}

function runAudit() {
  console.log('--- FocusMate AI i18n Audit ---');

  if (!fs.existsSync(bnPath)) {
    console.error(`[FAIL] Bengali locale file missing at: ${bnPath}`);
    process.exit(1);
  }
  if (!fs.existsSync(enPath)) {
    console.error(`[FAIL] English locale file missing at: ${enPath}`);
    process.exit(1);
  }

  const bnRaw = JSON.parse(fs.readFileSync(bnPath, 'utf8'));
  const enRaw = JSON.parse(fs.readFileSync(enPath, 'utf8'));

  const bnFlat = flattenObject(bnRaw);
  const enFlat = flattenObject(enRaw);

  const bnKeys = Object.keys(bnFlat).sort();
  const enKeys = Object.keys(enFlat).sort();

  let hasError = false;

  // 1. Check for keys in BN missing from EN
  const missingInEn = bnKeys.filter((k) => !enKeys.includes(k));
  if (missingInEn.length > 0) {
    console.error(`[FAIL] Keys present in bn.json but missing from en.json (${missingInEn.length}):`);
    missingInEn.forEach((k) => console.error(`  - ${k}`));
    hasError = true;
  }

  // 2. Check for keys in EN missing from BN
  const missingInBn = enKeys.filter((k) => !bnKeys.includes(k));
  if (missingInBn.length > 0) {
    console.error(`[FAIL] Keys present in en.json but missing from bn.json (${missingInBn.length}):`);
    missingInBn.forEach((k) => console.error(`  - ${k}`));
    hasError = true;
  }

  // 3. Check for empty values
  for (const [k, v] of Object.entries(bnFlat)) {
    if (!v || (typeof v === 'string' && v.trim() === '')) {
      console.error(`[FAIL] Empty translation for key in bn.json: ${k}`);
      hasError = true;
    }
  }
  for (const [k, v] of Object.entries(enFlat)) {
    if (!v || (typeof v === 'string' && v.trim() === '')) {
      console.error(`[FAIL] Empty translation for key in en.json: ${k}`);
      hasError = true;
    }
  }

  // 4. Check placeholder parity
  const commonKeys = bnKeys.filter((k) => enKeys.includes(k));
  for (const k of commonKeys) {
    const bnParams = extractPlaceholders(bnFlat[k]);
    const enParams = extractPlaceholders(enFlat[k]);
    if (JSON.stringify(bnParams) !== JSON.stringify(enParams)) {
      console.error(`[FAIL] Placeholder mismatch for key: ${k}`);
      console.error(`       bn: [${bnParams.join(', ')}] vs en: [${enParams.join(', ')}]`);
      hasError = true;
    }
  }

  if (hasError) {
    console.error('\n❌ i18n Audit FAILED with errors.');
    process.exit(1);
  } else {
    console.log(`\n✅ i18n Audit PASSED: ${commonKeys.length} keys in complete parity across bn and en.`);
  }
}

runAudit();
