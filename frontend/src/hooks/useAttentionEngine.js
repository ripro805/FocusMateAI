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

  const lastAttentionStateRef = useRef('focused');

  /**
   * Draw futuristic biometric Face Mesh HUD on the canvas.
   */
  const drawFaceMesh = useCallback((ctx, landmarks, width, height, isPrivacy, attentionState = 'focused', timestamp = 0) => {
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

    // State-aware color palette
    const isDrowsy = attentionState === 'drowsy';
    const isDistracted = attentionState === 'distracted';
    const primaryHex = isDrowsy ? '#fb7185' : isDistracted ? '#fbbf24' : '#22d3ee';
    const primaryRgba = isDrowsy
      ? (a) => `rgba(251, 113, 133, ${a})`
      : isDistracted
        ? (a) => `rgba(251, 191, 36, ${a})`
        : (a) => `rgba(34, 211, 238, ${a})`;
    const eyeRgba = isDrowsy
      ? (a) => `rgba(244, 63, 94, ${a})`
      : isDistracted
        ? (a) => `rgba(245, 158, 11, ${a})`
        : (a) => `rgba(52, 211, 153, ${a})`;
    const eyeHex = isDrowsy ? '#f43f5e' : isDistracted ? '#f59e0b' : '#34d399';
    const browRgba = isDrowsy
      ? 'rgba(244, 63, 94, 0.85)'
      : isDistracted
        ? 'rgba(251, 146, 60, 0.85)'
        : 'rgba(167, 139, 250, 0.85)';

    // Compute facial bounding box in pixel coordinates
    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;
    for (let i = 0; i < landmarks.length; i++) {
      const lx = landmarks[i].x * width;
      const ly = landmarks[i].y * height;
      if (lx < minX) minX = lx;
      if (lx > maxX) maxX = lx;
      if (ly < minY) minY = ly;
      if (ly > maxY) maxY = ly;
    }

    const faceW = Math.max(1, maxX - minX);
    const faceH = Math.max(1, maxY - minY);
    const padX = faceW * 0.14;
    const padY = faceH * 0.12;
    const bx = Math.max(4, minX - padX);
    const by = Math.max(4, minY - padY);
    const bw = Math.min(width - bx - 4, faceW + padX * 2);
    const bh = Math.min(height - by - 4, faceH + padY * 2);

    // 0A. Subtle biometric bounding frame + glowing corner brackets
    const bracketLen = Math.max(12, Math.min(24, Math.min(bw, bh) * 0.16));
    ctx.strokeStyle = primaryRgba(isPrivacy ? 0.16 : 0.12);
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, bw, bh);

    // Animated biometric scanline inside face box
    const rawPhase = ((timestamp || performance.now()) * 0.0007) % 2;
    const scanNorm = rawPhase <= 1 ? rawPhase : 2 - rawPhase;
    const scanY = by + scanNorm * bh;
    const scanGrad = ctx.createLinearGradient(bx, scanY - 14, bx, scanY + 14);
    scanGrad.addColorStop(0, primaryRgba(0));
    scanGrad.addColorStop(0.5, primaryRgba(isPrivacy ? 0.24 : 0.16));
    scanGrad.addColorStop(1, primaryRgba(0));
    ctx.fillStyle = scanGrad;
    ctx.fillRect(bx, Math.max(by, scanY - 14), bw, Math.min(28, by + bh - Math.max(by, scanY - 14)));

    ctx.strokeStyle = primaryRgba(isPrivacy ? 0.85 : 0.72);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bx + 2, scanY);
    ctx.lineTo(bx + bw - 2, scanY);
    ctx.stroke();

    // Glowing L-shaped corner target brackets
    ctx.save();
    ctx.strokeStyle = primaryHex;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.shadowBlur = 8;
    ctx.shadowColor = primaryHex;
    ctx.beginPath();
    // Top-left
    ctx.moveTo(bx, by + bracketLen);
    ctx.lineTo(bx, by);
    ctx.lineTo(bx + bracketLen, by);
    // Top-right
    ctx.moveTo(bx + bw - bracketLen, by);
    ctx.lineTo(bx + bw, by);
    ctx.lineTo(bx + bw, by + bracketLen);
    // Bottom-right
    ctx.moveTo(bx + bw, by + bh - bracketLen);
    ctx.lineTo(bx + bw, by + bh);
    ctx.lineTo(bx + bw - bracketLen, by + bh);
    // Bottom-left
    ctx.moveTo(bx + bracketLen, by + bh);
    ctx.lineTo(bx, by + bh);
    ctx.lineTo(bx, by + bh - bracketLen);
    ctx.stroke();

    // Mid-edge reticle ticks
    ctx.lineWidth = 1.2;
    ctx.shadowBlur = 0;
    ctx.strokeStyle = primaryRgba(0.55);
    const midX = bx + bw / 2;
    const midY = by + bh / 2;
    ctx.beginPath();
    ctx.moveTo(midX, by - 4);
    ctx.lineTo(midX, by + 4);
    ctx.moveTo(midX, by + bh - 4);
    ctx.lineTo(midX, by + bh + 4);
    ctx.moveTo(bx - 4, midY);
    ctx.lineTo(bx + 4, midY);
    ctx.moveTo(bx + bw - 4, midY);
    ctx.lineTo(bx + bw + 4, midY);
    ctx.stroke();
    ctx.restore();

    // 0B. Triangulated facial structure wireframe struts
    const wireframeStruts = [
      [10, 168, 6, 197, 195, 5, 4, 1, 152], // Vertical facial centerline + nose bridge
      [234, 168, 454],                      // Upper cheekbone truss
      [234, 4, 454],                        // Mid-face nasal truss
      [10, 33, 234],                        // Left temple truss
      [10, 263, 454],                       // Right temple truss
      [234, 61, 152],                       // Left jawline truss
      [454, 291, 152],                      // Right jawline truss
      [33, 1, 263],                         // Eye-to-nose triangulation
    ];
    for (const strut of wireframeStruts) {
      drawPolyline(strut, primaryRgba(isPrivacy ? 0.34 : 0.24), 0.9, false);
    }

    // 1. Face Oval (subtle dual-stroke contour)
    drawPolyline(MESH_FACE_OVAL, primaryRgba(isPrivacy ? 0.78 : 0.45), isPrivacy ? 1.6 : 1.3, true);

    // 2. Eyes
    drawPolyline(MESH_LEFT_EYE, eyeRgba(0.95), 1.6, true);
    drawPolyline(MESH_RIGHT_EYE, eyeRgba(0.95), 1.6, true);

    // 3. Eyebrows
    drawPolyline(MESH_LEFT_EYEBROW, browRgba, 1.6);
    drawPolyline(MESH_RIGHT_EYEBROW, browRgba, 1.6);

    // 4. Lips Outer
    drawPolyline(MESH_LIPS_OUTER, primaryRgba(0.62), 1.25, true);

    // 5. Iris Lock-On Reticles (Gaze tracking nodes)
    const rightIris = landmarks[IRIS_RIGHT_CENTER];
    const leftIris = landmarks[IRIS_LEFT_CENTER];
    const drawIrisReticle = (pt) => {
      const ix = pt.x * width;
      const iy = pt.y * height;

      // Outer targeting ring
      ctx.save();
      ctx.strokeStyle = eyeRgba(0.65);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(ix, iy, 7.5, 0, Math.PI * 2);
      ctx.stroke();

      // Micro crosshair ticks
      ctx.beginPath();
      ctx.moveTo(ix - 10, iy);
      ctx.lineTo(ix - 5, iy);
      ctx.moveTo(ix + 5, iy);
      ctx.lineTo(ix + 10, iy);
      ctx.moveTo(ix, iy - 10);
      ctx.lineTo(ix, iy - 5);
      ctx.moveTo(ix, iy + 5);
      ctx.lineTo(ix, iy + 10);
      ctx.stroke();

      // Glowing iris core
      ctx.fillStyle = eyeHex;
      ctx.shadowBlur = 8;
      ctx.shadowColor = eyeHex;
      ctx.beginPath();
      ctx.arc(ix, iy, 2.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(ix, iy, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    if (rightIris) drawIrisReticle(rightIris);
    if (leftIris) drawIrisReticle(leftIris);

    // 6. Structural vertex glowing anchor nodes
    const keyPoints = [1, 4, 10, 33, 133, 152, 168, 234, 263, 362, 454, 61, 291];
    for (const idx of keyPoints) {
      const pt = landmarks[idx];
      if (pt) {
        const px = pt.x * width;
        const py = pt.y * height;
        ctx.fillStyle = primaryRgba(0.32);
        ctx.beginPath();
        ctx.arc(px, py, isPrivacy ? 3.8 : 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = primaryHex;
        ctx.beginPath();
        ctx.arc(px, py, isPrivacy ? 2 : 1.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(px, py, 0.75, 0, Math.PI * 2);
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
            drawFaceMesh(ctx, landmarks, w, h, privacyMode, lastAttentionStateRef.current, timestamp);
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
      {
        ear,
        yaw,
        pitch,
        mar,
        landmarks,
        faceFound,
        phone: phoneRef.current,
        web: webRef.current,
        bookDetected: phoneRef.current?.bookDetected ?? null,
      },
      timestamp
    );
    lastAttentionStateRef.current = snapshot.state;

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
