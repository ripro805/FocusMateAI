/**
 * fetch-models.mjs
 * Downloads model binaries that are excluded from git.
 * Usage: node scripts/fetch-models.mjs
 */

import { createWriteStream, existsSync, mkdirSync, createReadStream } from 'fs';
import { pipeline } from 'stream/promises';
import { createHash } from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const MODELS = [
  {
    name: 'efficientdet_lite0.tflite',
    url: 'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float32/1/efficientdet_lite0.tflite',
    dest: 'frontend/public/models/efficientdet_lite0.tflite',
    sha256: null, // Set to actual SHA-256 after download; run: Get-FileHash frontend/public/models/efficientdet_lite0.tflite -Algorithm SHA256
    required: false, // optional feature
  },
];

async function sha256File(filePath) {
  const hash = createHash('sha256');
  const stream = createReadStream(filePath);
  for await (const chunk of stream) hash.update(chunk);
  return hash.digest('hex');
}

async function downloadModel(model) {
  const dest = path.resolve(ROOT, model.dest);
  const dir = path.dirname(dest);

  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    console.log(`  Created directory: ${dir}`);
  }

  if (existsSync(dest)) {
    if (model.sha256) {
      const actual = await sha256File(dest);
      if (actual.toLowerCase() === model.sha256.toLowerCase()) {
        console.log(`  ✓ ${model.name} already present and verified.`);
        return;
      }
      console.log(`  ! ${model.name} checksum mismatch — re-downloading…`);
    } else {
      console.log(`  ✓ ${model.name} already present (no checksum to verify).`);
      return;
    }
  }

  console.log(`  ↓ Downloading ${model.name}…`);
  const response = await fetch(model.url);
  if (!response.ok) {
    const msg = `Failed to download ${model.url}: HTTP ${response.status}`;
    if (model.required) throw new Error(msg);
    console.warn(`  ⚠ ${msg} (optional — skipping)`);
    return;
  }

  const writer = createWriteStream(dest);
  await pipeline(response.body, writer);

  if (model.sha256) {
    const actual = await sha256File(dest);
    if (actual.toLowerCase() !== model.sha256.toLowerCase()) {
      throw new Error(`Checksum mismatch for ${model.name}. Expected ${model.sha256}, got ${actual}`);
    }
    console.log(`  ✓ ${model.name} downloaded and verified.`);
  } else {
    console.log(`  ✓ ${model.name} downloaded.`);
    console.log(`    SHA-256: ${await sha256File(dest)}`);
  }
}

async function main() {
  console.log('Fetching FocusMate AI models…\n');
  for (const model of MODELS) {
    console.log(`[${model.name}]`);
    try {
      await downloadModel(model);
    } catch (err) {
      if (model.required) {
        console.error(`  ✗ ${err.message}`);
        process.exit(1);
      } else {
        console.warn(`  ⚠ ${err.message} (optional — continuing)`);
      }
    }
  }
  console.log('\nDone.');
}

main();
