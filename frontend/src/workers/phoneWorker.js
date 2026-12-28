/**
 * phoneWorker.js – Module Worker for phone detection via MediaPipe ObjectDetector.
 *
 * Receives:
 *   {type:'init', modelPath, scoreThreshold, maxResults, modelInputSize}
 *   {type:'infer', frame: ImageBitmap, frameW, frameH}
 *
 * Sends:
 *   {type:'ready'}
 *   {type:'progress', fraction}
 *   {type:'result', detections:[{box:{x,y,w,h},score}], inferenceMs}
 *   {type:'error', message}
 */

/* global self */

import { FilesetResolver, ObjectDetector } from '@mediapipe/tasks-vision';

let detector = null;
let modelInputSize = 320;
let initPromise = null;

/** Downscale an ImageBitmap to a square OffscreenCanvas, returning the canvas. */
function downscale(bitmap, size) {
  const canvas = new OffscreenCanvas(size, size);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, size, size);
  return canvas;
}

/** Normalise a MediaPipe detection result to our {box,score,category} format. */
function normalise(mpResult, origW, origH) {
  const detections = [];
  for (const det of mpResult.detections ?? []) {
    const cat = det.categories?.[0];
    if (!cat) continue;
    const bb = det.boundingBox;
    if (!bb) continue;
    // MediaPipe returns absolute pixel coords relative to the INPUT image (downscaled)
    // We need to convert back to original frame relative (0-1)
    detections.push({
      box: {
        x: bb.originX / origW,
        y: bb.originY / origH,
        w: bb.width  / origW,
        h: bb.height / origH,
      },
      score: cat.score,
      category: cat.categoryName || 'cell phone',
    });
  }
  return detections;
}

async function init({ modelPath, scoreThreshold, maxResults, modelInputSize: inputSize }) {
  modelInputSize = inputSize ?? 320;

  try {
    // Report progress: wasm loading
    self.postMessage({ type: 'progress', fraction: 0.1 });

    const vision = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
    );

    self.postMessage({ type: 'progress', fraction: 0.4 });

    detector = await ObjectDetector.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: modelPath,
        delegate: 'GPU', // falls back to CPU automatically
      },
      runningMode: 'VIDEO',
      scoreThreshold: scoreThreshold ?? 0.3,
      maxResults: maxResults ?? 5,
      categoryAllowlist: ['cell phone', 'book'],
    });

    self.postMessage({ type: 'progress', fraction: 1.0 });
    self.postMessage({ type: 'ready' });
  } catch (err) {
    self.postMessage({ type: 'error', message: String(err?.message ?? err) });
  }
}

async function infer({ frame, frameW, frameH, nowMs }) {
  if (!detector) {
    frame.close?.();
    self.postMessage({ type: 'error', message: 'Detector not initialised' });
    return;
  }

  const t0 = performance.now();

  let canvas;
  try {
    // Downscale to MODEL_INPUT_SIZE
    canvas = downscale(frame, modelInputSize);
  } finally {
    // Always close the transferred bitmap immediately after downscale
    frame.close?.();
  }

  try {
    const timestamp = nowMs ?? performance.now();
    const result = detector.detectForVideo(canvas, timestamp);
    const inferenceMs = performance.now() - t0;

    // Detections are relative to the downscaled canvas; map back to original frame
    // Because we drew bitmap→canvas with aspect-distortion, we correct via original dims
    const detections = normalise(result, modelInputSize, modelInputSize).map(d => ({
      box: {
        x: d.box.x,          // already 0-1 relative to canvas; same ratio
        y: d.box.y,
        w: d.box.w,
        h: d.box.h,
      },
      score: d.score,
      category: d.category,
    }));

    self.postMessage({ type: 'result', detections, inferenceMs });
  } catch (err) {
    self.postMessage({ type: 'error', message: String(err?.message ?? err) });
  }
}

self.onmessage = async (event) => {
  const msg = event.data;
  if (!msg?.type) return;

  switch (msg.type) {
    case 'init':
      if (initPromise) {
        // Already initialising; wait and re-notify
        await initPromise;
        self.postMessage({ type: 'ready' });
        return;
      }
      initPromise = init(msg);
      await initPromise;
      break;

    case 'infer':
      await infer(msg);
      break;

    default:
      self.postMessage({ type: 'error', message: `Unknown message type: ${msg.type}` });
  }
};
