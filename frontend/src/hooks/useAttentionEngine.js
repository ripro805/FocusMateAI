/**
 * FocusMate AI - useAttentionEngine Hook (Module 1 + Module 2)
 * High-performance processing loop integrating:
 * - MediaPipe FaceLandmarker
 * - Metrics (EAR, MAR, HeadPose, Luminance)
 * - Module 2 AttentionEngine (PERCLOS, Yawns, Gaze, Reading Mode, Fatigue)
 * - Canvas mesh rendering at 60 FPS
 * - Throttled React state updates at 10 FPS (100ms)
 * - Background tab resilience via setTimeout loop (~5 FPS) when document is hidden
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { AttentionEngine } from '../lib/attentionEngine.js';
import { getEAR, getMAR, getHeadPose, getBrightness } from '../lib/metrics.js';
import {
  UI_UPDATE_INTERVAL_MS,
  LOW_LIGHT_THRESHOLD,
  ATTENTION_STATES,
  MESH_FACE_OVAL,
  MESH_LEFT_EYE,
  MESH_RIGHT_EYE,
  MESH_LEFT_EYEBROW,
  MESH_RIGHT_EYEBROW,
  MESH_LIPS_OUTER,
  IRIS_RIGHT_CENTER,
  IRIS_LEFT_CENTER,
} from '../lib/constants.js';

const INITIAL_STATE = {
  state: ATTENTION_STATES.IDLE,
  reasons: [],
  fatigueLevel: 0,
  activeMode: 'normal',
  isReadingMode: false,
  readingDurationS: 0,

  rawEAR: 0.30,
  smoothedEAR: 0.30,
  earThreshold: 0.20,
  rawYaw: 0,
  rawPitch: 0,
  relativeYaw: 0,
  relativePitch: 0,
  mar: 0.18,

  perclos: 0,
  perclosLevel: 'alert',
  blinkRatePerMin: 0,
  avgBlinkDurationS: 0.20,
  isMicrosleep: false,
  blinkCount: 0,

  sessionYawnCount: 0,
  isYawning: false,
  yawnDuration: 0,

  gazeH: 0.5,
  gazeV: 0.5,
  isGazeOnScreen: true,
  isGazeDistracted: false,

  focusScore: 100,
  focusStreak: 0,
  bestFocusStreak: 0,
  totalActiveTime: 0,
  timeInState: {
    [ATTENTION_STATES.FOCUSED]: 0,
    [ATTENTION_STATES.DISTRACTED]: 0,
    [ATTENTION_STATES.DROWSY]: 0,
  },
  timeline: Array(60).fill(ATTENTION_STATES.IDLE),
  faceFound: false,
  brightness: 120,
  isLowLight: false,
};

export function useAttentionEngine({
  videoRef,
  canvasRef,
  isRunning,
  privacyMode = false,
  detectFace,
  calibrationProfile = null,
  sensitivity = 'medium',
  gentleMode = false,
  manualReadingMode = false,
  onFrameData = null, // for calibration wizard sample feeding
  targetFps = null, // Module 7 Desk Stand: e.g. 10 FPS throttle
  phone = null,
  web = null,
  onVideoFrame = null,
}) {
  const engineRef = useRef(new AttentionEngine());
  const phoneRef = useRef(phone);
  phoneRef.current = phone;
  const webRef = useRef(web);
  webRef.current = web;
  const rafIdRef = useRef(null);
  const timeoutIdRef = useRef(null);
  const lastFrameTimeRef = useRef(0);
  const lastStatePushRef = useRef(0);
  const lastBrightnessCheckRef = useRef(0);
  const currentBrightnessRef = useRef(120);

  // Sync engine configuration when settings or calibration change
  useEffect(() => {
    engineRef.current.configure({
      calibration: calibrationProfile,
      sensitivity,
      gentleMode,
      manualReadingMode,
    });
  }, [calibrationProfile, sensitivity, gentleMode, manualReadingMode]);

  // React state pushed at max 10 FPS
  const [engineState, setEngineState] = useState(INITIAL_STATE);

  // Synthetic Detector Hook for Playwright E2E testing (Stripped in production builds)
  useEffect(() => {
    if (import.meta.env.VITE_E2E === '1') {
      window.__FOCUSMATE_SYNTHETIC_DETECTOR__ = {
        setState: (st) => setEngineState((prev) => ({ ...prev, ...st })),
        getState: () => engineState,
      };
      return () => {
        delete window.__FOCUSMATE_SYNTHETIC_DETECTOR__;
      };
    }
  }, [engineState]);

  /**
   * Draw Face Mesh skeleton on the canvas.
   */
  const drawFaceMesh = useCallback((ctx, landmarks, width, height, isPrivacy) => {
    ctx.clearRect(0, 0, width, height);

    if (isPrivacy) {
      // Privacy mode: opaque dark sci-fi background so video is completely hidden
      ctx.fillStyle = '#060a17';
      ctx.fillRect(0, 0, width, height);

      // Subtle tech background grid
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.05)';
      ctx.lineWidth = 1;
      const step = 24;
      for (let x = 0; x < width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    }

    if (!landmarks || landmarks.length === 0) return;

    const drawPolyline = (indices, strokeStyle, lineWidth, close = false) => {
      ctx.beginPath();
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      for (let i = 0; i < indices.length; i++) {
        const pt = landmarks[indices[i]];
        if (!pt) continue;
        const x = pt.x * width;
        const y = pt.y * height;
        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }

      if (close) ctx.closePath();
      ctx.stroke();
    };

    ctx.save();

    // 1. Face Oval
    drawPolyline(MESH_FACE_OVAL, isPrivacy ? 'rgba(34, 211, 238, 0.7)' : 'rgba(34, 211, 238, 0.35)', isPrivacy ? 1.5 : 1.2, true);

    // 2. Eyes
    drawPolyline(MESH_LEFT_EYE, 'rgba(52, 211, 153, 0.9)', 1.5, true);
    drawPolyline(MESH_RIGHT_EYE, 'rgba(52, 211, 153, 0.9)', 1.5, true);

    // 3. Eyebrows
    drawPolyline(MESH_LEFT_EYEBROW, 'rgba(139, 92, 246, 0.85)', 1.5);
    drawPolyline(MESH_RIGHT_EYEBROW, 'rgba(139, 92, 246, 0.85)', 1.5);

    // 4. Lips Outer
    drawPolyline(MESH_LIPS_OUTER, 'rgba(34, 211, 238, 0.55)', 1.2, true);

    // 5. Iris Centers (Gaze tracking nodes)
    const rightIris = landmarks[IRIS_RIGHT_CENTER];
    const leftIris = landmarks[IRIS_LEFT_CENTER];
    if (rightIris && leftIris) {
      ctx.fillStyle = '#34d399';
      ctx.shadowBlur = 6;
      ctx.shadowColor = '#34d399';
      ctx.beginPath();
      ctx.arc(rightIris.x * width, rightIris.y * height, 3, 0, Math.PI * 2);
      ctx.arc(leftIris.x * width, leftIris.y * height, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // 6. Key points glowing dots
    const keyPoints = [1, 4, 33, 133, 263, 362, 168];
    ctx.fillStyle = '#22d3ee';
    for (const idx of keyPoints) {
      const pt = landmarks[idx];
      if (pt) {
        ctx.beginPath();
        ctx.arc(pt.x * width, pt.y * height, isPrivacy ? 2.5 : 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }, []);

  // Main high-frequency processing tick
  const processFrame = useCallback((timestamp) => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    let faceFound = false;
    let ear = 0.30;
    let mar = 0.18;
    let yaw = 0;
    let pitch = 0;
    let landmarks = null;

    if (video && video.readyState >= 2 && video.videoWidth > 0) {
      const w = video.videoWidth;
      const h = video.videoHeight;

      if (canvas && (canvas.width !== w || canvas.height !== h)) {
        canvas.width = w;
        canvas.height = h;
      }

      // Periodic brightness estimation (every 500ms)
      if (timestamp - lastBrightnessCheckRef.current > 500) {
        currentBrightnessRef.current = getBrightness(video);
        lastBrightnessCheckRef.current = timestamp;
      }

      // Run MediaPipe Face Detection
      const result = detectFace ? detectFace(video, timestamp) : null;

      if (result && result.faceLandmarks && result.faceLandmarks.length > 0) {
        landmarks = result.faceLandmarks[0];
        const matrix = result.facialTransformationMatrixes ? result.facialTransformationMatrixes[0] : null;

        faceFound = true;
        ear = getEAR(landmarks);
        mar = getMAR(landmarks);
        const pose = getHeadPose(matrix, landmarks);
        yaw = pose.yaw;
        pitch = pose.pitch;

        // Render face mesh directly to canvas in loop
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            drawFaceMesh(ctx, landmarks, w, h, privacyMode);
          }
        }

        // Notify video frame for phone detector
        if (onVideoFrame) {
          let minX = 1; let minY = 1; let maxX = 0; let maxY = 0;
          for (let i = 0; i < landmarks.length; i++) {
            const p = landmarks[i];
            if (p.x < minX) minX = p.x;
            if (p.x > maxX) maxX = p.x;
            if (p.y < minY) minY = p.y;
            if (p.y > maxY) maxY = p.y;
          }
          const faceBox = { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
          onVideoFrame(video, faceBox, { w, h });
        }
      } else {
        faceFound = false;
        if (onVideoFrame) {
          onVideoFrame(video, null, { w, h });
        }
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            if (privacyMode) {
              ctx.fillStyle = '#060a17';
              ctx.fillRect(0, 0, w, h);
            } else {
              ctx.clearRect(0, 0, w, h);
            }
          }
        }
      }
    }

    // Update Attention Engine
    const snapshot = engineRef.current.update(
      { ear, yaw, pitch, mar, landmarks, faceFound, phone: phoneRef.current, web: webRef.current },
      timestamp
    );

    // Feed frame to calibration wizard if active
    if (onFrameData) {
      onFrameData({
        ear,
        mar,
        yaw,
        pitch,
        landmarks,
        gazeH: snapshot.gazeH,
        gazeV: snapshot.gazeV,
        faceFound,
        brightness: currentBrightnessRef.current,
      });
    }

    const isLowLight = currentBrightnessRef.current < LOW_LIGHT_THRESHOLD;

    // Throttle React state push to max 10 FPS (100ms)
    if (timestamp - lastStatePushRef.current >= UI_UPDATE_INTERVAL_MS) {
      setEngineState({
        ...snapshot,
        brightness: currentBrightnessRef.current,
        isLowLight,
      });
      lastStatePushRef.current = timestamp;
    }
  }, [detectFace, drawFaceMesh, onFrameData, privacyMode, videoRef, canvasRef]);

  // Main lifecycle loop (rAF when tab is active; throttled setTimeout when tab is hidden)
  useEffect(() => {
    if (!isRunning) {
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
      if (timeoutIdRef.current) clearTimeout(timeoutIdRef.current);
      rafIdRef.current = null;
      timeoutIdRef.current = null;

      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
      return;
    }

    let isCancelled = false;

    const minInterval = targetFps ? 1000 / targetFps : 0;

    const rAFLoop = (timestamp) => {
      if (isCancelled) return;

      // If document becomes hidden, switch to low-frequency background timer loop
      if (typeof document !== 'undefined' && document.hidden) {
        timeoutIdRef.current = setTimeout(bgLoop, 200); // 5 FPS
        return;
      }

      const elapsed = timestamp - lastFrameTimeRef.current;
      if (!minInterval || elapsed >= minInterval) {
        lastFrameTimeRef.current = timestamp;
        processFrame(timestamp);
      }
      rafIdRef.current = requestAnimationFrame(rAFLoop);
    };

    const bgLoop = () => {
      if (isCancelled) return;

      // If document becomes visible again, resume 60 FPS rAF loop
      if (typeof document !== 'undefined' && !document.hidden) {
        rafIdRef.current = requestAnimationFrame(rAFLoop);
        return;
      }

      processFrame(performance.now());
      timeoutIdRef.current = setTimeout(bgLoop, 200); // 5 FPS background processing
    };

    rafIdRef.current = requestAnimationFrame(rAFLoop);

    return () => {
      isCancelled = true;
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
      if (timeoutIdRef.current) clearTimeout(timeoutIdRef.current);
    };
  }, [isRunning, processFrame, canvasRef]);

  const resetSession = useCallback(() => {
    engineRef.current.reset();
    setEngineState({ ...INITIAL_STATE });
  }, []);

  return {
    engineState,
    resetSession,
  };
}
