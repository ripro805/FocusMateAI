/**
 * FocusMate AI - useAttentionEngine Hook
 * Connects video stream, MediaPipe FaceLandmarker, Metrics, and AttentionEngine.
 * 
 * Performance Optimized:
 * - Runs 60 FPS animation loop with requestAnimationFrame
 * - Directly renders HUD canvas mesh in rAF loop
 * - Throttles React setState updates to ~10 FPS (100ms) to eliminate React re-render lag
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { AttentionEngine } from '../lib/attentionEngine.js';
import { getEAR, getHeadPose, getBrightness } from '../lib/metrics.js';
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
} from '../lib/constants.js';

const INITIAL_STATE = {
  state: ATTENTION_STATES.IDLE,
  smoothedEAR: 0.30,
  smoothedYaw: 0,
  smoothedPitch: 0,
  focusScore: 100,
  focusStreak: 0,
  bestFocusStreak: 0,
  blinkCount: 0,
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
  privacyMode,
  detectFace,
}) {
  const engineRef = useRef(new AttentionEngine());
  const rafIdRef = useRef(null);
  const lastStatePushRef = useRef(0);
  const lastBrightnessCheckRef = useRef(0);
  const currentBrightnessRef = useRef(120);

  // React state pushed at max 10 FPS
  const [engineState, setEngineState] = useState(INITIAL_STATE);

  /**
   * Draw Face Mesh skeleton on the canvas.
   */
  const drawFaceMesh = useCallback((ctx, landmarks, width, height, isPrivacy) => {
    ctx.clearRect(0, 0, width, height);

    if (isPrivacy) {
      // Privacy mode: render opaque dark sci-fi background so video is completely hidden
      ctx.fillStyle = '#060a17';
      ctx.fillRect(0, 0, width, height);

      // Subtle tech background grid in canvas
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

    // Helper to draw landmark polyline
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

    // 5. Key points glowing dots (iris / nose tip)
    const keyPoints = [1, 4, 33, 133, 263, 362, 168];
    ctx.fillStyle = '#22d3ee';
    for (const idx of keyPoints) {
      const pt = landmarks[idx];
      if (pt) {
        ctx.beginPath();
        ctx.arc(pt.x * width, pt.y * height, isPrivacy ? 2.5 : 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }, []);

  // Main high-frequency rAF loop
  useEffect(() => {
    if (!isRunning) {
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      // Clear canvas on stop
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        }
      }
      return;
    }

    const loop = (timestamp) => {
      const video = videoRef.current;
      const canvas = canvasRef.current;

      let faceFound = false;
      let ear = 0.30;
      let yaw = 0;
      let pitch = 0;

      if (video && video.readyState >= 2 && video.videoWidth > 0) {
        const w = video.videoWidth;
        const h = video.videoHeight;

        // Sync canvas resolution with video dimensions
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
          const landmarks = result.faceLandmarks[0];
          const matrix = result.facialTransformationMatrixes ? result.facialTransformationMatrixes[0] : null;

          faceFound = true;
          ear = getEAR(landmarks);
          const pose = getHeadPose(matrix, landmarks);
          yaw = pose.yaw;
          pitch = pose.pitch;

          // Render face mesh directly to canvas in rAF loop
          if (canvas) {
            const ctx = canvas.getContext('2d');
            if (ctx) {
              drawFaceMesh(ctx, landmarks, w, h, privacyMode);
            }
          }
        } else {
          // No face detected in this frame
          faceFound = false;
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

      // Update pure JS Attention Engine
      const snapshot = engineRef.current.update(
        { ear, yaw, pitch, faceFound },
        timestamp
      );

      const isLowLight = currentBrightnessRef.current < LOW_LIGHT_THRESHOLD;

      // Throttle React state update to max 10 FPS (~100ms)
      if (timestamp - lastStatePushRef.current >= UI_UPDATE_INTERVAL_MS) {
        setEngineState({
          ...snapshot,
          brightness: currentBrightnessRef.current,
          isLowLight,
        });
        lastStatePushRef.current = timestamp;
      }

      rafIdRef.current = requestAnimationFrame(loop);
    };

    rafIdRef.current = requestAnimationFrame(loop);

    return () => {
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [isRunning, privacyMode, detectFace, drawFaceMesh, videoRef, canvasRef]);

  const resetSession = useCallback(() => {
    engineRef.current.reset();
    setEngineState({ ...INITIAL_STATE });
  }, []);

  return {
    engineState,
    resetSession,
  };
}
