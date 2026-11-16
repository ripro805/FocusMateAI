/**
 * FocusMate AI - useFaceLandmarker Hook
 * Loads MediaPipe FaceLandmarker with GPU delegate and auto-fallback to CPU.
 * Runs 100% in the client browser - no images or video leave the client machine.
 * 
 * Optimized for React 18:
 * - Module-level singleton prevents duplicate shader compiling & wasm re-downloads
 * - Survives React 18 StrictMode double-invocation without getting cancelled
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { FilesetResolver, FaceLandmarker } from '@mediapipe/tasks-vision';
import { MEDIAPIPE_VISION_WASM_CDN, FACE_LANDMARKER_MODEL_URL } from '../lib/constants.js';

// Module-level singletons to survive React 18 StrictMode & avoid re-downloading 10MB model
let cachedVisionResolver = null;
let cachedLandmarker = null;
let cachedDelegate = 'GPU';
let initPromise = null;

async function getOrCreateLandmarker() {
  if (cachedLandmarker) {
    return { landmarker: cachedLandmarker, delegate: cachedDelegate };
  }

  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    try {
      // 1. Initialize WebAssembly resolver
      if (!cachedVisionResolver) {
        cachedVisionResolver = await FilesetResolver.forVisionTasks(MEDIAPIPE_VISION_WASM_CDN);
      }

      let landmarker = null;
      let delegate = 'GPU';

      // 2. Attempt High-Performance GPU Delegate
      try {
        landmarker = await FaceLandmarker.createFromOptions(cachedVisionResolver, {
          baseOptions: {
            modelAssetPath: FACE_LANDMARKER_MODEL_URL,
            delegate: 'GPU',
          },
          outputFaceBlendshapes: false,
          outputFacialTransformationMatrixes: true,
          runningMode: 'VIDEO',
          numFaces: 1,
        });
        delegate = 'GPU';
      } catch (gpuErr) {
        console.warn('FaceLandmarker: GPU delegate failed, auto-falling back to CPU delegate...', gpuErr);
        // 3. Fallback to CPU Delegate
        landmarker = await FaceLandmarker.createFromOptions(cachedVisionResolver, {
          baseOptions: {
            modelAssetPath: FACE_LANDMARKER_MODEL_URL,
            delegate: 'CPU',
          },
          outputFaceBlendshapes: false,
          outputFacialTransformationMatrixes: true,
          runningMode: 'VIDEO',
          numFaces: 1,
        });
        delegate = 'CPU';
      }

      cachedLandmarker = landmarker;
      cachedDelegate = delegate;
      return { landmarker, delegate };
    } catch (err) {
      initPromise = null; // Reset promise so retry is possible
      throw err;
    }
  })();

  return initPromise;
}

export function useFaceLandmarker() {
  const [isLoading, setIsLoading] = useState(!cachedLandmarker);
  const [isReady, setIsReady] = useState(!!cachedLandmarker);
  const [delegateUsed, setDelegateUsed] = useState(cachedDelegate);
  const [error, setError] = useState(null);
  const landmarkerRef = useRef(cachedLandmarker);

  useEffect(() => {
    let isMounted = true;

    if (cachedLandmarker) {
      landmarkerRef.current = cachedLandmarker;
      setIsReady(true);
      setIsLoading(false);
      setDelegateUsed(cachedDelegate);
      return;
    }

    setIsLoading(true);
    setError(null);

    getOrCreateLandmarker()
      .then(({ landmarker, delegate }) => {
        if (isMounted) {
          landmarkerRef.current = landmarker;
          setDelegateUsed(delegate);
          setIsReady(true);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          console.error('Failed to initialize MediaPipe FaceLandmarker:', err);
          setError(err.message || 'Failed to download or initialize face detection model.');
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  /**
   * Run inference on a single video frame.
   * Monotonically increasing timestamp is required by MediaPipe VIDEO mode.
   * 
   * @param {HTMLVideoElement} videoElement 
   * @param {number} timestampMs 
   * @returns {Object|null} MediaPipe FaceLandmarkerResult or null
   */
  const detect = useCallback((videoElement, timestampMs = performance.now()) => {
    const landmarker = landmarkerRef.current || cachedLandmarker;
    if (!landmarker || !videoElement || videoElement.readyState < 2) {
      return null;
    }

    try {
      return landmarker.detectForVideo(videoElement, timestampMs);
    } catch (err) {
      return null;
    }
  }, []);

  return {
    isLoading,
    isReady,
    delegateUsed,
    error,
    detect,
  };
}
