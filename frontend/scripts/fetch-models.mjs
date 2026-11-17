/**
 * FocusMate AI - Offline Model & Wasm Asset Fetcher
 * Copies @mediapipe/tasks-vision wasm files to public/mediapipe/wasm/
 * and verifies/downloads face_landmarker.task to public/models/face_landmarker.task
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import https from 'https';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const wasmSrcDir = path.join(rootDir, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');
const wasmDestDir = path.join(rootDir, 'public', 'mediapipe', 'wasm');
const modelsDir = path.join(rootDir, 'public', 'models');
const taskFilePath = path.join(modelsDir, 'face_landmarker.task');

const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function copyWasmFiles() {
  ensureDir(wasmDestDir);
  if (!fs.existsSync(wasmSrcDir)) {
    console.warn(`[fetch-models] wasm source dir not found: ${wasmSrcDir}`);
    return;
  }
  const files = fs.readdirSync(wasmSrcDir);
  for (const file of files) {
    fs.copyFileSync(path.join(wasmSrcDir, file), path.join(wasmDestDir, file));
  }
  console.log(`[fetch-models] Copied ${files.length} wasm files to ${wasmDestDir}`);
}

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (response) => {
      if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
        // Handle redirect
        downloadFile(response.headers.location, dest).then(resolve).catch(reject);
        return;
      }
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to download ${url}: status code ${response.statusCode}`));
        return;
      }
      response.pipe(file);
      file.on('finish', () => {
        file.close(() => resolve());
      });
    }).on('error', (err) => {
      fs.unlink(dest, () => {});
      reject(err);
    });
  });
}

async function main() {
  copyWasmFiles();
  ensureDir(modelsDir);

  if (fs.existsSync(taskFilePath) && fs.statSync(taskFilePath).size > 100000) {
    console.log(`[fetch-models] Model already present: ${taskFilePath} (${fs.statSync(taskFilePath).size} bytes)`);
    return;
  }

  console.log(`[fetch-models] Downloading face_landmarker.task from ${MODEL_URL}...`);
  await downloadFile(MODEL_URL, taskFilePath);
  console.log(`[fetch-models] Successfully downloaded model (${fs.statSync(taskFilePath).size} bytes)`);
}

main().catch((err) => {
  console.error('[fetch-models] Error:', err);
  process.exit(1);
});
