/**
 * usePhoneDetection.js
 * Orchestrates PhoneDetector, PhoneTracker, PhoneUsage, AdaptiveRateController, PhoneAllowed.
 * Returns phone state to be consumed by the session and HUD.
 */
import { useState, useRef, useCallback, useEffect } from 'react';
import { PhoneDetector } from '../lib/phone/phoneDetector.js';
import { PhoneTracker } from '../lib/phone/tracker.js';
import { PhoneUsage } from '../lib/phone/usage.js';
import { AdaptiveRateController } from '../lib/phone/adaptiveRate.js';
import { PhoneAllowed } from '../lib/phone/phoneAllowed.js';

export function usePhoneDetection({ enabled = false, sensitivity = 'medium', lowPowerMode = false } = {}) {
  const [status, setStatus] = useState({ state: 'none', confidence: 0, reasons: [], isTipNeeded: false });
  const [loadState, setLoadState] = useState('idle'); // 'idle' | 'loading' | 'ready' | 'error'
  const [loadProgress, setLoadProgress] = useState(0);
  const [allowedMode, setAllowedMode] = useState('off');
  const [tracks, setTracks] = useState([]);
  const [bookDetected, setBookDetected] = useState(false);

  const detector = useRef(null);
  const tracker = useRef(new PhoneTracker());
  const usage = useRef(new PhoneUsage({ sensitivity }));
  const rate = useRef(new AdaptiveRateController({ lowPowerMode }));
  const phoneAllowed = useRef(new PhoneAllowed());
  const enabledRef = useRef(enabled);
  const sensitivityRef = useRef(sensitivity);
  const lastBookSeenMsRef = useRef(0);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  useEffect(() => {
    sensitivityRef.current = sensitivity;
    usage.current = new PhoneUsage({ sensitivity });
  }, [sensitivity]);

  useEffect(() => {
    rate.current.setLowPowerMode(lowPowerMode);
  }, [lowPowerMode]);

  // Load model when enabled
  useEffect(() => {
    if (!enabled) return;
    if (detector.current?.isReady) return;

    const d = new PhoneDetector();
    detector.current = d;
    setLoadState('loading');

    d.load({ onProgress: (f) => setLoadProgress(f) })
      .then(() => setLoadState('ready'))
      .catch(() => setLoadState('error'));

    return () => {
      d.dispose();
      detector.current = null;
      setLoadState('idle');
    };
  }, [enabled]);

  // Tab visibility → pause rate
  useEffect(() => {
    const handler = () => rate.current.setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  }, []);

  /**
   * Call this from the face detection loop, passing the video element.
   * @param {HTMLVideoElement} videoEl
   * @param {{x,y,w,h}|null} faceBox - normalized face bounding box
   * @param {{w:number,h:number}} frameDims
   * @param {number} faceFps
   */
  const processFrame = useCallback((videoEl, faceBox, frameDims, faceFps) => {
    if (!enabledRef.current || !detector.current?.isReady) return;

    rate.current.setFaceFps(faceFps ?? 15);
    const now = performance.now();
    if (!rate.current.shouldInfer(now)) return;

    // Check phone-allowed expiry
    phoneAllowed.current.checkExpiry(Date.now());

    const t0 = performance.now();
    detector.current.infer(videoEl, now, (detections, inferenceMs) => {
      const inferNow = performance.now();
      rate.current.recordInference(inferenceMs ?? (inferNow - t0));

      const safeDetections = detections || [];
      const phoneDetections = safeDetections.filter((d) => !d.category || d.category === 'cell phone');
      const hasBook = safeDetections.some((d) => d.category === 'book' && (d.score ?? 0) >= 0.30);

      if (hasBook) {
        lastBookSeenMsRef.current = inferNow;
        setBookDetected(true);
      } else if (lastBookSeenMsRef.current && inferNow - lastBookSeenMsRef.current <= 3000) {
        setBookDetected(true);
      } else {
        setBookDetected(false);
      }

      const updatedTracks = tracker.current.update(phoneDetections, inferNow, frameDims);
      setTracks(updatedTracks);

      const result = usage.current.update(updatedTracks, frameDims, faceBox, inferNow);
      setStatus(result);
    });
  }, []);

  const setAllowMode = useCallback((mode) => {
    phoneAllowed.current.setMode(mode);
    setAllowedMode(mode);
  }, []);

  const dismissTip = useCallback(() => {
    usage.current.dismissTip();
  }, []);

  const reset = useCallback(() => {
    tracker.current.reset();
    usage.current.reset();
    phoneAllowed.current.reset();
    lastBookSeenMsRef.current = 0;
    setStatus({ state: 'none', confidence: 0, reasons: [], isTipNeeded: false });
    setAllowedMode('off');
    setTracks([]);
    setBookDetected(false);
  }, []);

  return {
    status, // { state, confidence, reasons, isTipNeeded }
    isAllowed: phoneAllowed.current ? phoneAllowed.current.isAllowed : false,
    allowedMode,
    loadState, // 'idle' | 'loading' | 'ready' | 'error'
    loadProgress,
    tracks,
    bookDetected,
    processFrame,
    setAllowMode,
    dismissTip,
    reset,
    isReady: loadState === 'ready',
    hz: rate.current.currentHz,
    p95Ms: rate.current.p95Ms,
    modelVersion: detector.current?.modelVersion || 'efficientdet-lite0-v1',
  };
}

export default usePhoneDetection;
