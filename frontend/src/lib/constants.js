/**
 * FocusMate AI - System Constants & Thresholds
 * Module 1 + Module 2 Configuration.
 * All configurable parameters are centralized here to eliminate magic numbers.
 */

// ==========================================
// 1. Core Attention & Drowsiness Defaults
// ==========================================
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

// MediaPipe Model URLs (Self-hosted offline first with CDN fallback)
export const LOCAL_MEDIAPIPE_VISION_WASM = '/mediapipe/wasm';
export const LOCAL_FACE_LANDMARKER_MODEL = '/models/face_landmarker.task';
export const MEDIAPIPE_VISION_WASM_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
export const FACE_LANDMARKER_MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

// ==========================================
// 2. Facial Landmark Indices
// ==========================================
// MediaPipe FaceMesh canonical 468/478 landmarks
export const LEFT_EYE_INDICES = [362, 385, 387, 263, 373, 380];
export const RIGHT_EYE_INDICES = [33, 160, 158, 133, 153, 144];

// Gaze & Iris landmarks (MediaPipe FaceLandmarker with irises)
export const IRIS_RIGHT_CENTER = 468;
export const IRIS_LEFT_CENTER = 473;
export const RIGHT_EYE_OUTER = 33;
export const RIGHT_EYE_INNER = 133;
export const LEFT_EYE_INNER = 362;
export const LEFT_EYE_OUTER = 263;
export const RIGHT_EYE_UPPER = 159;
export const RIGHT_EYE_LOWER = 145;
export const LEFT_EYE_UPPER = 386;
export const LEFT_EYE_LOWER = 374;

// Default Gaze Bounding Range (horizontal and vertical ratio)
export const DEFAULT_GAZE_BOUNDS = {
  minH: 0.22,
  maxH: 0.78,
  minV: 0.20,
  maxV: 0.80,
};
export const GAZE_SMOOTHING_ALPHA = 0.35; // Exponential moving average factor

// Mouth Aspect Ratio (MAR) Indices for Yawn Detection
// Inner upper lip: 13, Inner lower lip: 14
// Left mouth corner: 78, Right mouth corner: 308
export const MOUTH_INDICES = {
  innerUpper: 13,
  innerLower: 14,
  leftCorner: 78,
  rightCorner: 308,
};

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

// ==========================================
// 3. Module 2: PERCLOS & Fatigue Levels
// ==========================================
export const PERCLOS_WINDOW_MS = 60000;      // 60-second sliding window
export const PERCLOS_ALERT_MAX = 15;        // < 15%: Alert
export const PERCLOS_TIRED_MAX = 30;        // 15% - 30%: Tired
export const PERCLOS_DROWSY_RISK = 30;      // > 30%: Drowsy Risk
export const MICROSLEEP_SECONDS = 1.0;      // Continuous eye closure > 1.0s

export const PERCLOS_THRESHOLDS = {
  ALERT: PERCLOS_ALERT_MAX,
  TIRED: PERCLOS_TIRED_MAX,
  DROWSY_RISK: PERCLOS_DROWSY_RISK,
};

export const FATIGUE_LEVELS = {
  ALERT: 0,
  TIRED: 1,
  DROWSY_RISK: 2,
  EXHAUSTED: 3,
};

// ==========================================
// 4. Module 2: Yawn Detection
// ==========================================
export const DEFAULT_YAWN_MAR = 0.55;       // Default mouth aspect ratio threshold
export const YAWN_DURATION_SECONDS = 1.5;   // Continuous duration required for a yawn
export const YAWN_FATIGUE_THRESHOLD = 3;    // 3 yawns in 10 minutes raises fatigue level by 1
export const YAWN_WINDOW_MS = 600000;       // 10 minutes (600,000 ms)

// ==========================================
// 5. Module 2: Reading / Writing Mode
// ==========================================
export const READING_PITCH_MIN = 15;        // Relative pitch down (degrees) to enter studying_down
export const READING_PITCH_MAX = 45;        // Relative pitch down upper bound
export const READING_MAX_AUTO_SECONDS = 600;// 10 minutes continuous reading before gentle reminder
export const NODDING_OFF_VELOCITY = 35;     // Pitch drop velocity (degrees/sec) triggering nodding-off alert

// ==========================================
// 6. Module 2: Calibration Constants
// ==========================================
export const CALIBRATION_STEPS = {
  PRE_TIPS: 'pre_tips',
  NEUTRAL: 'neutral',
  CLOSED: 'closed',
  SCREEN: 'screen',
  DONE: 'done',
};

export const CALIBRATION_DURATIONS = {
  [CALIBRATION_STEPS.NEUTRAL]: 10,   // 10 seconds neutral look
  [CALIBRATION_STEPS.CLOSED]: 4,     // 4 seconds eyes closed
  [CALIBRATION_STEPS.SCREEN]: 12,    // 12 seconds 4-corner screen sweep (optional)
};

export const CALIBRATION_QUALITY = {
  MIN_EAR_DIFF: 0.06,                // openEAR - closedEAR must be >= 0.06
  MAX_MISSING_FACE_RATIO: 0.20,      // Face missing for > 20% of samples triggers retry
  MIN_BRIGHTNESS: 35,                // Minimum acceptable luminance
  CLAMP_EAR_MIN: 0.12,               // Lower clamp for computed earThreshold
  CLAMP_EAR_MAX: 0.28,               // Upper clamp for computed earThreshold
};

// ==========================================
// 7. Module 2: Alert System & Escalation
// ==========================================
export const ALERT_LEVELS = {
  NONE: 0,
  LEVEL_1: 1, // Soft: Edge glow + Toast
  LEVEL_2: 2, // Medium: Audio tone + Vibration
  LEVEL_3: 3, // Strong: Repeating alarm + Voice speech + Full-screen overlay
};

export const ALERT_CONFIG = {
  COOLDOWN_MS: 20000,                // 20s cooldown between same alert types
  INITIAL_SILENCE_MS: 5000,          // 5s initial quiet period after start
  MAX_LEVEL_3_PER_10MIN: 3,          // Max level 3 alerts in 10 mins before break suggestion
  LEVEL_1_DELAY_S: 0.5,              // Delay to fire Level 1
  LEVEL_2_DELAY_S: 3.0,              // Delay to escalate to Level 2
  LEVEL_3_DELAY_S: 6.0,              // Delay to escalate to Level 3
};

// ==========================================
// 8. Module 2: Sensitivity Presets
// ==========================================
export const SENSITIVITY_MODES = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
};

export const SENSITIVITY_PRESETS = {
  [SENSITIVITY_MODES.LOW]: {
    label: 'Low',
    drowsyMultiplier: 1.35,          // 2.0s drowsy
    distractMultiplier: 1.35,        // 4.0s distract
    poseLimitMultiplier: 1.25,       // ±31° limits
    perclosMultiplier: 1.25,         // Higher threshold for tired
    description: 'Forgiving. Best for casual studying and frequent movement.',
  },
  [SENSITIVITY_MODES.MEDIUM]: {
    label: 'Medium (Standard)',
    drowsyMultiplier: 1.0,           // 1.5s drowsy
    distractMultiplier: 1.0,         // 3.0s distract
    poseLimitMultiplier: 1.0,        // ±25° limits
    perclosMultiplier: 1.0,
    description: 'Balanced focus monitoring for standard study sessions.',
  },
  [SENSITIVITY_MODES.HIGH]: {
    label: 'High (Strict)',
    drowsyMultiplier: 0.8,           // 1.2s drowsy
    distractMultiplier: 0.7,         // 2.1s distract
    poseLimitMultiplier: 0.8,        // ±20° limits
    perclosMultiplier: 0.85,
    description: 'Strict alerts. Ideal for intense exam prep & deep work.',
  },
};

// ==========================================
// 9. Attention States & Visual Configurations
// ==========================================
export const ATTENTION_STATES = {
  IDLE: 'idle',
  FOCUSED: 'focused',
  DISTRACTED: 'distracted',
  DROWSY: 'drowsy',
};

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
    description: 'Head turned away or looking off-screen',
  },
  [ATTENTION_STATES.DROWSY]: {
    label: 'Drowsiness Alert!',
    badge: 'DROWSY',
    color: '#f43f5e',
    glow: 'rgba(244, 63, 94, 0.8)',
    border: 'border-rose-500',
    text: 'text-rose-400',
    bg: 'bg-rose-500/10',
    description: 'Signs of fatigue or prolonged eye closure detected',
  },
};
