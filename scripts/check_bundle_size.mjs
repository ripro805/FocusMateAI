import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distAssets = path.resolve(__dirname, '..', 'frontend', 'dist', 'assets');

console.log('[bundle-check] Inspecting production build artifacts in:', distAssets);

if (!fs.existsSync(distAssets)) {
  console.error('ERROR: dist/assets folder does not exist. Run "npm run build" in frontend first.');
  process.exit(1);
}

const files = fs.readdirSync(distAssets);
let failed = false;

// Performance budget limits in KB
const BUDGETS = {
  vendorJs: 700, // 700 KB max for large vendor chunks (React + Recharts + Framer Motion)
  appJs: 350,    // 350 KB max for application logic
  css: 120,      // 120 KB max for Tailwind CSS bundle
};

files.forEach(file => {
  const filePath = path.join(distAssets, file);
  const stat = fs.statSync(filePath);
  const sizeKb = Math.round(stat.size / 1024);

  if (file.endsWith('.js')) {
    if (file.startsWith('vendor-')) {
      if (sizeKb > BUDGETS.vendorJs) {
        console.error(`❌ Vendor chunk ${file} (${sizeKb} KB) exceeds budget of ${BUDGETS.vendorJs} KB`);
        failed = true;
      } else {
        console.log(`✅ Vendor chunk ${file}: ${sizeKb} KB (Budget: ${BUDGETS.vendorJs} KB)`);
      }
    } else {
      if (sizeKb > BUDGETS.appJs) {
        console.error(`❌ App chunk ${file} (${sizeKb} KB) exceeds budget of ${BUDGETS.appJs} KB`);
        failed = true;
      } else {
        console.log(`✅ App chunk ${file}: ${sizeKb} KB (Budget: ${BUDGETS.appJs} KB)`);
      }
    }
  } else if (file.endsWith('.css')) {
    if (sizeKb > BUDGETS.css) {
      console.error(`❌ CSS bundle ${file} (${sizeKb} KB) exceeds budget of ${BUDGETS.css} KB`);
      failed = true;
    } else {
      console.log(`✅ CSS bundle ${file}: ${sizeKb} KB (Budget: ${BUDGETS.css} KB)`);
    }
  }
});

if (failed) {
  console.error('\n❌ Performance budget exceeded. Optimize chunk splitting or remove unnecessary packages.');
  process.exit(1);
}

console.log('\n🎉 All bundle assets are within performance budgets!');
