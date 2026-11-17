import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ogPath = path.resolve(__dirname, '..', 'frontend', 'public', 'og-image.svg');

console.log('[og-gen] Generating Open Graph social share image...');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" fill="none">
  <rect width="1200" height="630" fill="#0f172a" />
  <circle cx="950" cy="315" r="300" fill="#0284c7" opacity="0.15" filter="blur(80px)" />
  <circle cx="250" cy="150" r="220" fill="#6366f1" opacity="0.1" filter="blur(80px)" />
  
  <!-- Logo / Badge -->
  <rect x="100" y="90" width="180" height="42" rx="21" fill="#0284c7" fill-opacity="0.2" stroke="#38bdf8" stroke-width="1.5" />
  <text x="190" y="117" font-family="-apple-system, sans-serif" font-size="16" font-weight="bold" fill="#38bdf8" text-anchor="middle">FOCUSMATE AI</text>
  
  <!-- Title & Tagline -->
  <text x="100" y="240" font-family="-apple-system, sans-serif" font-size="64" font-weight="800" fill="#f8fafc">Your AI Study Mate</text>
  <text x="100" y="320" font-family="-apple-system, sans-serif" font-size="64" font-weight="800" fill="#38bdf8">That Keeps You Focused</text>
  <text x="100" y="400" font-family="-apple-system, sans-serif" font-size="26" fill="#94a3b8" max-width="800">
    Real-time attention and drowsiness detection for students.
  </text>
  <text x="100" y="440" font-family="-apple-system, sans-serif" font-size="26" fill="#94a3b8">
    100% in-browser privacy — video NEVER leaves your device.
  </text>

  <!-- Privacy Shield Badge -->
  <g transform="translate(100, 500)">
    <rect width="360" height="50" rx="10" fill="#1e293b" stroke="#334155" />
    <circle cx="25" cy="25" r="10" fill="#10b981" fill-opacity="0.2" stroke="#10b981" stroke-width="2" />
    <path d="M22 25L24 27L28 23" stroke="#10b981" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
    <text x="48" y="32" font-family="-apple-system, sans-serif" font-size="17" font-weight="600" fill="#e2e8f0">100% Client-Side Privacy Promise</text>
  </g>
</svg>
`;

fs.writeFileSync(ogPath, svg, 'utf-8');
console.log('✅ Generated Open Graph image at:', ogPath);
