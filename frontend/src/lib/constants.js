/**
 * FocusMate AI - System Constants & Thresholds
 * All configurable parameters are centralized here to avoid magic numbers.
 */

// Attention & Drowsiness Detection Thresholds
export const EAR_THRESHOLD = 0.20;       // Eye Aspect Ratio below this indicates closed eyes
export const DROWSY_SECONDS = 1.5;       // Consecutive seconds with closed eyes to trigger "Drowsy"
export const YAW_LIMIT = 25;             // Head rotation right/left (degrees) to trigger "Distracted"
export const PITCH_LIMIT = 25;           // Head tilt up/down (degrees) to trigger "Distracted"
export const DISTRACT_SECONDS = 3.0;     // Consecutive seconds looking away to trigger "Distracted"
export const NO_FACE_SECONDS = 2.0;      // Consecutive seconds without detected face (counts as Distracted)

// Ambient Light Threshold (0-255 luminance scale)
export const LOW_LIGHT_THRESHOLD = 45;

// Smoothing & Buffer Sizes
export const MOVING_AVERAGE_WINDOW = 5;  // Smoothing window frames for EAR, Yaw, Pitch
export const STATE_TIMELINE_SECONDS = 60; // Rolling history window for state timeline bar
export const UI_UPDATE_INTERVAL_MS = 100; // Throttle React state update to 10 FPS (100ms)

// Blink Detection Window (seconds)
export const MIN_BLINK_DURATION_S = 0.05; // 50ms min to eliminate noise/glitches
export const MAX_BLINK_DURATION_S = 0.50; // 500ms max to count as a normal blink rather than microsleep

// Camera Resolution
export const CAMERA_CONFIG = {
  width: 640,
  height: 480,
  facingMode: 'user',
};

// MediaPipe Model URLs
export const MEDIAPIPE_VISION_WASM_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
export const FACE_LANDMARKER_MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

// Facial Landmark Indices for Eye Aspect Ratio (EAR)
// MediaPipe FaceMesh canonical 468/478 landmarks
export const LEFT_EYE_INDICES = [362, 385, 387, 263, 373, 380];
export const RIGHT_EYE_INDICES = [33, 160, 158, 133, 153, 144];

// Key Landmark groups for lightweight HUD Mesh rendering
export const MESH_FACE_OVAL = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288,
  397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136,
  172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109, 10
];

export const MESH_LEFT_EYE = [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398, 362];
export const MESH_RIGHT_EYE = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246, 33];
export const MESH_LEFT_EYEBROW = [276, 283, 282, 295, 285, 300, 293, 334, 296, 336];
export const MESH_RIGHT_EYEBROW = [46, 53, 52, 65, 55, 70, 63, 105, 66, 107];
export const MESH_LIPS_OUTER = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185, 61];

// Attention States
export const ATTENTION_STATES = {
  IDLE: 'idle',
  FOCUSED: 'focused',
  DISTRACTED: 'distracted',
  DROWSY: 'drowsy',
};

// UI Accent Colors & Glows per State
export const STATE_CONFIG = {
  [ATTENTION_STATES.IDLE]: {
    label: 'Ready / Standby',
    badge: 'IDLE',
    color: '#64748b',
    glow: 'rgba(100, 116, 139, 0.4)',
    border: 'border-slate-600',
    text: 'text-slate-400',
    bg: 'bg-slate-500/10',
    description: 'Start session to begin real-time monitoring',
  },
  [ATTENTION_STATES.FOCUSED]: {
    label: 'Focused & Attentive',
    badge: 'FOCUSED',
    color: '#34d399',
    glow: 'rgba(52, 211, 153, 0.6)',
    border: 'border-emerald-500',
    text: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    description: 'Eyes on screen, posture optimal. Keep going!',
  },
  [ATTENTION_STATES.DISTRACTED]: {
    label: 'Distraction Detected',
    badge: 'DISTRACTED',
    color: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.65)',
    border: 'border-amber-500',
    text: 'text-amber-400',
    bg: 'bg-amber-500/10',
    description: 'Head turned away or looking off-screen for > 3s',
  },
  [ATTENTION_STATES.DROWSY]: {
    label: 'Drowsiness Alert!',
    badge: 'DROWSY',
    color: '#f43f5e',
    glow: 'rgba(244, 63, 94, 0.8)',
    border: 'border-rose-500',
    text: 'text-rose-400',
    bg: 'bg-rose-500/10',
    description: 'Eyes closed for > 1.5s. Wake up, take a deep breath!',
  },
};
