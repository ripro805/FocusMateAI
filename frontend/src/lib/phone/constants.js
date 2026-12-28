// All configurable phone-detection constants
export const MODEL_PATH = '/models/efficientdet_lite0.tflite';
export const MODEL_VERSION = 'efficientdet-lite0-v1';
export const MODEL_INPUT_SIZE = 320; // px
export const CATEGORY_NAME = 'cell phone';
export const SCORE_THRESHOLD = 0.30;
export const MAX_RESULTS = 5;

export const TARGET_CADENCE_HZ = 3;
export const LOW_POWER_CADENCE_HZ = 1;
export const INFERENCE_BUDGET_MS = 150;

// Adaptive rate thresholds
export const STEP_DOWN_P95_MS = 120;   // step 3→2 Hz if p95 > 120ms
export const STEP_DOWN_LOW_P95_MS = 170; // step 2→1 Hz if p95 > 170ms
export const STEP_UP_P95_MS = 60;      // step up if p95 < 60ms

// Tracking constants
export const IOU_ASSOCIATE_THRESHOLD = 0.25;
export const CENTROID_ASSOCIATE_PX = 80;
export const MAX_TRACKS = 2;
export const VISIBLE_K = 2; export const VISIBLE_M = 3; // K-of-M for visible hysteresis
export const DISAPPEAR_SECONDS = 2.0;

// Usage/state constants
export const IN_USE_SECONDS = 2;    // phone must be in-use state for 2s before firing
export const OUT_SECONDS = 3;       // return to idle/none after 3s without in-use signal
export const IDLE_TIP_AFTER_MIN = 10; // show idle-on-desk tip after 10 min
export const EMA_ALPHA = 0.4;

// In-use trigger thresholds
export const IN_USE_CONF_THRESHOLD = 0.58; // EMA confidence for in-use
export const IN_USE_BOX_MOTION_PX = 15;    // box centroid movement px per second
export const IN_USE_BOX_AREA_FRACTION = 0.024; // box occupies >2.4% of frame area
export const IN_USE_ASPECT_MIN = 0.4; // phone portrait/landscape aspect extremes
export const IN_USE_ASPECT_MAX = 2.5;

// Sensitivity presets: multiplier applied to in-use thresholds
export const SENSITIVITY_PRESETS = {
  low:    { confMult: 1.4, motionMult: 1.6, areaMult: 1.5 },
  medium: { confMult: 1.0, motionMult: 1.0, areaMult: 1.0 },
  high:   { confMult: 0.7, motionMult: 0.6, areaMult: 0.7 },
};

// Memory check
export const LOW_MEMORY_GB = 2;
