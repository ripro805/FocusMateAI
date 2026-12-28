/**
 * phoneDetector.js - ObjectDetector wrapper with worker + fallback.
 * Lazy loads the model, tries a Worker first, falls back to main-thread requestIdleCallback.
 */
import { MODEL_PATH, MODEL_VERSION, SCORE_THRESHOLD, MAX_RESULTS, MODEL_INPUT_SIZE } from './constants.js';

export class PhoneDetector {
  constructor() {
    this._worker = null;
    this._workerReady = false;
    this._workerLoading = false;
    this._loadPromise = null;
    this._pendingResolve = null;
    this._onResult = null; // callback: (detections, inferenceMs) => void
    this._onError = null;  // callback: (err) => void
    this._onProgress = null; // callback: (fraction) => void
    this.modelVersion = MODEL_VERSION;
    this._fallbackDetector = null;
    this._useFallback = false;
  }

  /** Load the model. Returns promise that resolves when ready. */
  async load({ onProgress } = {}) {
    if (this._loadPromise) return this._loadPromise;
    if (onProgress) this._onProgress = onProgress;

    this._loadPromise = new Promise((resolve, reject) => {
      this._pendingResolve = resolve;
      this._startWorker().catch(() => {
        // Worker failed, try fallback
        this._useFallback = true;
        this._loadFallback().then(resolve).catch(reject);
      });
    });
    return this._loadPromise;
  }

  async _startWorker() {
    this._workerLoading = true;
    return new Promise((resolve, reject) => {
      try {
        const worker = new Worker(new URL('../../workers/phoneWorker.js', import.meta.url), { type: 'module' });
        this._worker = worker;
        worker.onmessage = (e) => {
          const msg = e.data;
          if (msg.type === 'ready') {
            this._workerReady = true;
            this._workerLoading = false;
            if (this._pendingResolve) { this._pendingResolve(); this._pendingResolve = null; }
            resolve();
          } else if (msg.type === 'progress') {
            this._onProgress?.(msg.fraction);
          } else if (msg.type === 'result') {
            this._onResult?.(msg.detections, msg.inferenceMs);
          } else if (msg.type === 'error') {
            if (this._workerLoading) { this._workerLoading = false; reject(new Error(msg.message)); }
            else { this._onError?.(new Error(msg.message)); }
          }
        };
        worker.onerror = (e) => {
          this._workerLoading = false;
          reject(new Error(String(e.message)));
        };
        worker.postMessage({
          type: 'init',
          modelPath: MODEL_PATH,
          scoreThreshold: SCORE_THRESHOLD,
          maxResults: MAX_RESULTS,
          modelInputSize: MODEL_INPUT_SIZE,
        });
      } catch (err) {
        reject(err);
      }
    });
  }

  async _loadFallback() {
    // Main-thread fallback using dynamic import
    const { FilesetResolver, ObjectDetector } = await import('@mediapipe/tasks-vision');
    const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
    this._fallbackDetector = await ObjectDetector.createFromOptions(vision, {
      baseOptions: { modelAssetPath: MODEL_PATH, delegate: 'CPU' },
      runningMode: 'VIDEO',
      scoreThreshold: SCORE_THRESHOLD,
      maxResults: MAX_RESULTS,
      categoryAllowlist: ['cell phone', 'book'],
    });
    this._useFallback = true;
  }

  get isReady() {
    return this._workerReady || !!this._fallbackDetector;
  }

  /**
   * Infer from a video element or canvas (main thread only - creates ImageBitmap for worker).
   * @param {HTMLVideoElement|HTMLCanvasElement} source
   * @param {number} nowMs
   * @param {(detections, inferenceMs) => void} onResult
   */
  async infer(source, nowMs, onResult) {
    if (!this.isReady) return;
    this._onResult = onResult;

    if (!this._useFallback && this._worker) {
      try {
        const bitmap = await createImageBitmap(source);
        this._worker.postMessage(
          {
            type: 'infer',
            frame: bitmap,
            frameW: source.videoWidth || source.width,
            frameH: source.videoHeight || source.height,
            nowMs,
          },
          [bitmap]
        );
      } catch (e) {
        this._onError?.(e);
      }
    } else if (this._fallbackDetector) {
      requestIdleCallback(
        () => {
          try {
            const t0 = performance.now();
            const result = this._fallbackDetector.detectForVideo(source, nowMs);
            const inferenceMs = performance.now() - t0;
            const detections = (result.detections ?? []).map((d) => ({
              box: {
                x: d.boundingBox.originX / source.videoWidth,
                y: d.boundingBox.originY / source.videoHeight,
                w: d.boundingBox.width / source.videoWidth,
                h: d.boundingBox.height / source.videoHeight,
              },
              score: d.categories?.[0]?.score ?? 0,
            }));
            onResult(detections, inferenceMs);
          } catch (e) {
            this._onError?.(e);
          }
        },
        { timeout: 500 }
      );
    }
  }

  dispose() {
    this._worker?.terminate();
    this._worker = null;
    this._workerReady = false;
    this._fallbackDetector?.close?.();
    this._fallbackDetector = null;
  }
}

export default PhoneDetector;
