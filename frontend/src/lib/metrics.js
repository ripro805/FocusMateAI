/**
 * FocusMate AI - Metric Calculation Utilities (Module 1 + Module 2)
 * 
 * 1. getEAR(landmarks): Eye Aspect Ratio based on Soukupová & Čech (2016).
 * 2. getMAR(landmarks): Mouth Aspect Ratio for yawn and vocalization detection.
 * 3. getHeadPose(matrix, landmarks): Yaw, Pitch, Roll calculation from transformation matrix.
 * 4. getCompensatedEAR(rawEAR, relativePitch): Pitch-compensated EAR when looking down at notes.
 * 5. getCompensatedThreshold(baseThreshold, relativePitch): Pitch-compensated threshold helper.
 * 6. getBrightness(video): Real-time frame luminance estimation for low-light alerts.
 */

import {
  LEFT_EYE_INDICES,
  RIGHT_EYE_INDICES,
  MOUTH_INDICES,
  READING_PITCH_MIN,
} from './constants.js';

/**
 * Compute Euclidean distance between two 2D points.
 * @param {{x: number, y: number}} p1 
 * @param {{x: number, y: number}} p2 
 * @returns {number}
 */
export function euclideanDist(p1, p2) {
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
 * Calculates Mouth Aspect Ratio (MAR) for yawn and speech detection.
 * Uses inner lip landmarks:
 * Inner upper lip (13), Inner lower lip (14)
 * Left mouth corner (78), Right mouth corner (308)
 * 
 * MAR Formula:
 *           ||p13 - p14||
 *   MAR = -----------------
 *           ||p78 - p308||
 * 
 * Neutral mouth: 0.10 - 0.25
 * Talking/Smiling: 0.25 - 0.45
 * Yawning: > 0.55
 * 
 * @param {Array<{x: number, y: number}>} landmarks 
 * @returns {number}
 */
export function getMAR(landmarks) {
  if (!landmarks || landmarks.length < 350) {
    return 0.2;
  }

  const pUpper = landmarks[MOUTH_INDICES.innerUpper];
  const pLower = landmarks[MOUTH_INDICES.innerLower];
  const pLeft = landmarks[MOUTH_INDICES.leftCorner];
  const pRight = landmarks[MOUTH_INDICES.rightCorner];

  if (!pUpper || !pLower || !pLeft || !pRight) {
    return 0.2;
  }

  const verticalOpening = euclideanDist(pUpper, pLower);
  const horizontalWidth = euclideanDist(pLeft, pRight);

  if (horizontalWidth < 1e-6) return 0.2;

  const mar = verticalOpening / horizontalWidth;
  return Math.round(mar * 1000) / 1000;
}

/**
 * Pitch-Compensated EAR Calculation.
 * 
 * Problem:
 * When a student looks down at a textbook or notes (positive pitch ~15° to 45°),
 * the camera perspective foreshortens the palpebral fissure (vertical eyelid distance),
 * making completely open eyes appear artificially narrow (e.g., dropping from 0.28 to 0.17).
 * This produces false drowsiness alerts.
 * 
 * Solution:
 * We apply a documented linear compensation factor above READING_PITCH_MIN (15°):
 *   compensationFactor = 1.0 + min(0.35, max(0, (relativePitch - 15) * 0.010))
 *   compensatedEAR = rawEAR * compensationFactor
 * 
 * Example:
 *   relativePitch = 30°
 *   factor = 1.0 + (30 - 15) * 0.010 = 1.15
 *   rawEAR 0.18 becomes 0.207 (preventing false alert while looking down at a book).
 * 
 * @param {number} rawEAR 
 * @param {number} relativePitch - Pitch relative to calibrated neutral posture (degrees)
 * @returns {number} Compensated EAR
 */
export function getCompensatedEAR(rawEAR, relativePitch = 0) {
  if (relativePitch <= READING_PITCH_MIN) {
    return rawEAR;
  }

  const pitchDelta = relativePitch - READING_PITCH_MIN;
  // Maximum +35% expansion at 50° down
  const compensationFactor = 1.0 + Math.min(0.35, Math.max(0, pitchDelta * 0.010));
  const compensated = rawEAR * compensationFactor;
  return Math.round(compensated * 1000) / 1000;
}

/**
 * Alternative helper: returns pitch-compensated EAR threshold for comparison.
 * @param {number} baseThreshold 
 * @param {number} relativePitch 
 * @returns {number}
 */
export function getCompensatedThreshold(baseThreshold, relativePitch = 0) {
  if (relativePitch <= READING_PITCH_MIN) {
    return baseThreshold;
  }

  const pitchDelta = relativePitch - READING_PITCH_MIN;
  const compensationFactor = 1.0 + Math.min(0.35, Math.max(0, pitchDelta * 0.010));
  return Math.round((baseThreshold / compensationFactor) * 1000) / 1000;
}

/**
 * Derives Yaw and Pitch angles (in degrees) from MediaPipe Facial Transformation Matrix.
 * 
 * Conventions:
 * - Turning head RIGHT => Positive Yaw (+degrees)
 * - Turning head LEFT  => Negative Yaw (-degrees)
 * - Looking DOWN       => Positive Pitch (+degrees)
 * - Looking UP         => Negative Pitch (-degrees)
 * 
 * @param {Object|Array} matrixObj 
 * @param {Array} [landmarks] 
 * @returns {{yaw: number, pitch: number, roll: number}}
 */
export function getHeadPose(matrixObj, landmarks) {
  let m = null;

  if (matrixObj) {
    if (Array.isArray(matrixObj)) {
      m = matrixObj;
    } else if (matrixObj.data && (Array.isArray(matrixObj.data) || matrixObj.data instanceof Float32Array)) {
      m = matrixObj.data;
    }
  }

  if (m && m.length >= 16) {
    // Column-major representation in MediaPipe
    const r00 = m[0], r01 = m[4], r02 = m[8];
    const r10 = m[1], r11 = m[5], r12 = m[9];
    const r20 = m[2], r21 = m[6], r22 = m[10];

    // Pitch: Rotation around X-axis.
    const pitchRad = Math.atan2(-r12, Math.sqrt(r02 * r02 + r22 * r22));
    const pitchDeg = pitchRad * 180 / Math.PI;

    // Yaw: Rotation around Y-axis.
    const yawRad = Math.atan2(r02, r22);
    const yawDeg = yawRad * 180 / Math.PI;

    // Roll: Rotation around Z-axis.
    const rollRad = Math.atan2(r10, r00);
    const rollDeg = rollRad * 180 / Math.PI;

    return {
      yaw: Math.round(yawDeg * 10) / 10,
      pitch: Math.round(pitchDeg * 10) / 10,
      roll: Math.round(rollDeg * 10) / 10,
    };
  }

  // Geometric Fallback
  if (landmarks && landmarks.length >= 468) {
    const noseTip = landmarks[1];
    const chin = landmarks[152];
    const forehead = landmarks[10];
    const leftCheek = landmarks[263];
    const rightCheek = landmarks[33];

    if (noseTip && chin && forehead && leftCheek && rightCheek) {
      const eyeCenterX = (leftCheek.x + rightCheek.x) / 2;
      const eyeDist = Math.abs(leftCheek.x - rightCheek.x) || 0.1;
      const xDiff = (noseTip.x - eyeCenterX) / eyeDist;
      const fallbackYaw = -xDiff * 75;

      const faceCenterY = (forehead.y + chin.y) / 2;
      const faceHeight = Math.abs(chin.y - forehead.y) || 0.1;
      const yDiff = (noseTip.y - faceCenterY) / faceHeight;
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

// Reusable offscreen canvas for brightness calculation
let offscreenCanvas = null;
let offscreenCtx = null;
const SAMPLE_WIDTH = 64;
const SAMPLE_HEIGHT = 48;

/**
 * Estimates average frame brightness using an offscreen canvas sampling approach.
 * Returns an average luminance value between 0 (pitch dark) and 255 (blinding light).
 * 
 * @param {HTMLVideoElement} videoElement
 * @returns {number} Average brightness (0-255)
 */
export function getBrightness(videoElement) {
  if (!videoElement || videoElement.readyState < 2 || !videoElement.videoWidth) {
    return 100;
  }

  try {
    if (!offscreenCanvas) {
      offscreenCanvas = document.createElement('canvas');
      offscreenCanvas.width = SAMPLE_WIDTH;
      offscreenCanvas.height = SAMPLE_HEIGHT;
      offscreenCtx = offscreenCanvas.getContext('2d', { willReadFrequently: true });
    }

    if (!offscreenCtx) return 100;

    offscreenCtx.drawImage(videoElement, 0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);
    const frameData = offscreenCtx.getImageData(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT).data;

    let totalLuminance = 0;
    const totalPixels = SAMPLE_WIDTH * SAMPLE_HEIGHT;

    for (let i = 0; i < frameData.length; i += 4) {
      const r = frameData[i];
      const g = frameData[i + 1];
      const b = frameData[i + 2];
      totalLuminance += 0.299 * r + 0.587 * g + 0.114 * b;
    }

    return Math.round(totalLuminance / totalPixels);
  } catch (err) {
    return 100;
  }
}
