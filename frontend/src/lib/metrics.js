/**
 * FocusMate AI - Metric Calculation Utilities
 * 
 * 1. getEAR(landmarks): Eye Aspect Ratio calculation based on Soukupová & Čech (2016).
 * 2. getHeadPose(matrix, landmarks): Yaw and Pitch calculation from facial transformation matrix.
 * 3. getBrightness(video): Real-time frame luminance estimation for low-light alerts.
 */

import { LEFT_EYE_INDICES, RIGHT_EYE_INDICES } from './constants.js';

/**
 * Compute Euclidean distance between two 2D points.
 * @param {{x: number, y: number}} p1 
 * @param {{x: number, y: number}} p2 
 * @returns {number}
 */
function euclideanDist(p1, p2) {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Calculates Eye Aspect Ratio (EAR) for a single eye given 6 landmark points:
 * p1 (corner 1), p2 (upper 1), p3 (upper 2), p4 (corner 2), p5 (lower 2), p6 (lower 1).
 * 
 * EAR Formula:
 *           ||p2 - p6|| + ||p3 - p5||
 *   EAR = ----------------------------
 *                 2 * ||p1 - p4||
 * 
 * Open eyes typically register 0.25 - 0.35.
 * Closed eyes drop below 0.18 - 0.20.
 * 
 * @param {Array<{x: number, y: number}>} landmarks 
 * @param {number[]} indices - 6 indices in order [p1, p2, p3, p4, p5, p6]
 * @returns {number}
 */
function calculateSingleEyeEAR(landmarks, indices) {
  const p1 = landmarks[indices[0]];
  const p2 = landmarks[indices[1]];
  const p3 = landmarks[indices[2]];
  const p4 = landmarks[indices[3]];
  const p5 = landmarks[indices[4]];
  const p6 = landmarks[indices[5]];

  if (!p1 || !p2 || !p3 || !p4 || !p5 || !p6) {
    return 0.3; // Default safe fallback
  }

  // Vertical distances between eyelids
  const v1 = euclideanDist(p2, p6);
  const v2 = euclideanDist(p3, p5);

  // Horizontal distance between outer and inner eye corners
  const h = euclideanDist(p1, p4);

  if (h < 1e-6) return 0; // Prevent divide by zero

  return (v1 + v2) / (2.0 * h);
}

/**
 * Calculates the average Eye Aspect Ratio (EAR) across both eyes.
 * @param {Array<{x: number, y: number}>} landmarks - MediaPipe 468/478 landmarks
 * @returns {number} Average EAR (clamped between 0 and 1)
 */
export function getEAR(landmarks) {
  if (!landmarks || landmarks.length < 400) {
    return 0;
  }

  const leftEAR = calculateSingleEyeEAR(landmarks, LEFT_EYE_INDICES);
  const rightEAR = calculateSingleEyeEAR(landmarks, RIGHT_EYE_INDICES);

  const avgEAR = (leftEAR + rightEAR) / 2.0;
  return Math.max(0, Math.min(1, avgEAR));
}

/**
 * Derives Yaw and Pitch angles (in degrees) from the MediaPipe Facial Transformation Matrix.
 * 
 * Math & Conventions:
 * MediaPipe FaceLandmarker returns a 4x4 transformation matrix in column-major order:
 * | m0  m4  m8  m12 |
 * | m1  m5  m9  m13 |
 * | m2  m6  m10 m14 |
 * | m3  m7  m11 m15 |
 * 
 * Rotation submatrix R:
 *   R00 = m[0], R01 = m[4], R02 = m[8]
 *   R10 = m[1], R11 = m[5], R12 = m[9]
 *   R20 = m[2], R21 = m[6], R22 = m[10]
 * 
 * Sign Conventions Required:
 * - Turning head RIGHT => Positive Yaw (+degrees)
 * - Turning head LEFT  => Negative Yaw (-degrees)
 * - Looking DOWN       => Positive Pitch (+degrees)
 * - Looking UP         => Negative Pitch (-degrees)
 * 
 * @param {Object|Array} matrixObj - MediaPipe facialTransformationMatrixes[0]
 * @param {Array} [landmarks] - Optional fallback 3D landmarks if matrix is absent
 * @returns {{yaw: number, pitch: number, roll: number}}
 */
export function getHeadPose(matrixObj, landmarks) {
  let m = null;

  // Extract raw 16-element array from MediaPipe matrix representation
  if (matrixObj) {
    if (Array.isArray(matrixObj)) {
      m = matrixObj;
    } else if (matrixObj.data && (Array.isArray(matrixObj.data) || matrixObj.data instanceof Float32Array)) {
      m = matrixObj.data;
    }
  }

  if (m && m.length >= 16) {
    // Column-major representation
    const r00 = m[0], r01 = m[4], r02 = m[8];
    const r10 = m[1], r11 = m[5], r12 = m[9];
    const r20 = m[2], r21 = m[6], r22 = m[10];

    // Pitch: Rotation around X-axis.
    // Looking DOWN tilts head forward/down, making r12 negative in standard right-handed camera space.
    // Using atan2(-r12, sqrt(r02^2 + r22^2)) guarantees looking down yields positive pitch (+degrees).
    const pitchRad = Math.atan2(-r12, Math.sqrt(r02 * r02 + r22 * r22));
    const pitchDeg = pitchRad * 180 / Math.PI;

    // Yaw: Rotation around Y-axis.
    // Turning head RIGHT rotates around Y axis, making r02 positive in standard right-handed camera space.
    // Using atan2(r02, r22) guarantees turning right yields positive yaw (+degrees).
    const yawRad = Math.atan2(r02, r22);
    const yawDeg = yawRad * 180 / Math.PI;

    // Roll: Rotation around Z-axis (head tilt left/right)
    const rollRad = Math.atan2(r10, r00);
    const rollDeg = rollRad * 180 / Math.PI;

    return {
      yaw: Math.round(yawDeg * 10) / 10,
      pitch: Math.round(pitchDeg * 10) / 10,
      roll: Math.round(rollDeg * 10) / 10,
    };
  }

  // Geometric Fallback: calculate rough head pose using 3D facial landmarks if matrix is unavailable
  if (landmarks && landmarks.length >= 468) {
    const noseTip = landmarks[1];        // Nose tip
    const chin = landmarks[152];         // Chin bottom
    const forehead = landmarks[10];      // Forehead top
    const leftCheek = landmarks[263];    // Left eye outer corner
    const rightCheek = landmarks[33];    // Right eye outer corner

    if (noseTip && chin && forehead && leftCheek && rightCheek) {
      // Yaw calculation from nose offset relative to eye outer corners
      const eyeCenterX = (leftCheek.x + rightCheek.x) / 2;
      const eyeDist = Math.abs(leftCheek.x - rightCheek.x) || 0.1;
      const xDiff = (noseTip.x - eyeCenterX) / eyeDist;
      // In mirrored video, nose shifting left on screen corresponds to user turning right
      const fallbackYaw = -xDiff * 75;

      // Pitch calculation from nose vertical position relative to forehead-chin axis
      const faceCenterY = (forehead.y + chin.y) / 2;
      const faceHeight = Math.abs(chin.y - forehead.y) || 0.1;
      const yDiff = (noseTip.y - faceCenterY) / faceHeight;
      // Nose moving down on screen = looking down = positive pitch
      const fallbackPitch = (yDiff - 0.05) * 80;

      return {
        yaw: Math.round(fallbackYaw * 10) / 10,
        pitch: Math.round(fallbackPitch * 10) / 10,
        roll: 0,
      };
    }
  }

  return { yaw: 0, pitch: 0, roll: 0 };
}

// Reusable offscreen canvas for brightness calculation to minimize garbage collection
let offscreenCanvas = null;
let offscreenCtx = null;
const SAMPLE_WIDTH = 64;
const SAMPLE_HEIGHT = 48;

/**
 * Estimates average frame brightness using an offscreen canvas sampling approach.
 * Returns an average luminance value between 0 (pitch dark) and 255 (blinding light).
 * 
 * Luminance Formula (ITU-R BT.601 standard):
 *   Y = 0.299 * R + 0.587 * G + 0.114 * B
 * 
 * @param {HTMLVideoElement} videoElement
 * @returns {number} Average brightness (0-255)
 */
export function getBrightness(videoElement) {
  if (!videoElement || videoElement.readyState < 2 || !videoElement.videoWidth) {
    return 100; // Safe default during initialization
  }

  try {
    if (!offscreenCanvas) {
      offscreenCanvas = document.createElement('canvas');
      offscreenCanvas.width = SAMPLE_WIDTH;
      offscreenCanvas.height = SAMPLE_HEIGHT;
      offscreenCtx = offscreenCanvas.getContext('2d', { willReadFrequently: true });
    }

    if (!offscreenCtx) return 100;

    // Downscale draw to 64x48 for ultra-fast GPU-to-CPU readback
    offscreenCtx.drawImage(videoElement, 0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);
    const frameData = offscreenCtx.getImageData(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT).data;

    let totalLuminance = 0;
    const totalPixels = SAMPLE_WIDTH * SAMPLE_HEIGHT;

    for (let i = 0; i < frameData.length; i += 4) {
      const r = frameData[i];
      const g = frameData[i + 1];
      const b = frameData[i + 2];
      // Perceived human luminance formula
      totalLuminance += 0.299 * r + 0.587 * g + 0.114 * b;
    }

    return Math.round(totalLuminance / totalPixels);
  } catch (err) {
    // Canvas security or context error fallback
    return 100;
  }
}
