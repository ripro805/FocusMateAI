import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const legalConfigFile = path.join(rootDir, 'frontend', 'src', 'content', 'legal', 'config.js');
const requireLegal = process.env.VITE_REQUIRE_LEGAL === '1';

console.log('[legal-check] Checking legal pages and configuration...');

if (!fs.existsSync(legalConfigFile)) {
  console.error(`ERROR: Legal configuration not found at ${legalConfigFile}`);
  process.exit(1);
}

const content = fs.readFileSync(legalConfigFile, 'utf-8');
const hasPlaceholders = content.includes('[PLACEHOLDER');
const isDraft = content.includes('isDraft: true');

if (requireLegal) {
  if (hasPlaceholders || isDraft) {
    console.error('❌ FAIL: VITE_REQUIRE_LEGAL=1 is enforced, but legal pages contain draft placeholders or isDraft: true.');
    console.error('Please complete legal counsel review and replace all [PLACEHOLDER] values before release.');
    process.exit(1);
  }
  console.log('✅ Legal compliance check passed: No placeholders found for production.');
} else {
  if (hasPlaceholders || isDraft) {
    console.warn('⚠️  NOTICE: Legal documents are marked as DRAFT with placeholder entities. (Passes local/staging builds).');
  } else {
    console.log('✅ Legal check passed.');
  }
}
