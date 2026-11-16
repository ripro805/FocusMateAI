# FocusMate AI 🧠⚡ (Module 2)

> **"Your AI study mate that keeps you awake and focused."**

FocusMate AI is a futuristic real-time attention, drowsiness, and fatigue detection web application designed specifically for students. It monitors focus, posture, and alertness during study sessions and provides smart, non-annoying cognitive feedback.

---

## 🔒 Core Privacy Guarantee
**Video and facial landmarks NEVER leave your browser.**  
All facial landmark detection, iris gaze tracking, eye aspect ratio (EAR), and head pose estimation execute **100% client-side** using `@mediapipe/tasks-vision` (WebAssembly & WebGL GPU acceleration). The backend server never receives raw video, frames, or biometric footage.

---

## ✨ What's New in Module 2

1. **Guided Personal Baseline Calibration**:
   - 3-step futuristic wizard (Neutral Look 10s $\to$ Eyes Closed 4s $\to$ Screen Sweep 12s) with SVG countdown rings.
   - Computes personal `openEAR`, `closedEAR`, relative posture baselines (`neutralYaw`, `neutralPitch`), and screen gaze bounds.
   - Automatic quality validation rejects bad calibrations (face loss > 20%, low eye contrast < 0.06, dim lighting).
   - Profiles persist in `localStorage` under versioned keys.

2. **60-Second Sliding PERCLOS & Fatigue Monitoring**:
   - Industry-standard percentage of eye closure over a sliding 60-second timestamped window.
   - 3 distinct levels: Alert (<15%), Tired (15-30%), Drowsy Risk (>30%).
   - Immediate **Microsleep** detection (>1.0s continuous eye closure).
   - Tracks blinks per minute (BPM) and average blink duration (rising duration signals fatigue).

3. **Mouth Aspect Ratio (MAR) & Yawn Detection**:
   - Measures inner lip distance relative to mouth corners (landmarks 13, 14 vs 78, 308).
   - 1.5-second duration filter separates real physiological yawns from talking, laughing, or smiling.
   - 10-minute sliding window escalates fatigue when 3 or more yawns occur.

4. **Iris-Based Gaze Radar**:
   - MediaPipe iris landmarks (468, 473) mapped to inner/outer eye corners and eyelids.
   - Real-time crosshair radar displaying normalized horizontal and vertical gaze coordinates.
   - Off-screen look-away detection with 3-second distraction filter.

5. **Reading / Writing Desk Mode**:
   - Automatically detects downward head tilt (Pitch $15^\circ - 45^\circ$) when writing in notebooks or reading.
   - Applies linear pitch compensation to EAR so downward perspective does not trigger false drowsiness.
   - Fast downward pitch drop velocity ($\ge 35^\circ/\text{s}$) with eye closure triggers instant **Nodding-Off** Drowsy alert.

6. **Smart Multi-Level Alert System**:
   - **Level 1**: Subtle edge glow & floating cyber toast (silent).
   - **Level 2**: Noticeable border glow, synthesized warning tone, and device vibration.
   - **Level 3**: Full-screen pulsing takeover, procedural alarm pulse, Bengali speech synthesis ("অনুগ্রহ করে চোখ খুলুন এবং ফোকাস করুন"), and break suggestion.
   - 20-second cooldown prevents spamming.
   - 5-second initial silence warmup on session start.
   - Positive ascending chime (C5 $\to$ E5 $\to$ G5) on recovery to focused state.
   - **Gentle Mode**: Caps alerts to Level 1 visual only (ideal for late-night study).
   - Zero audio files: procedural Web Audio API synthesis + Web Speech API (`bn-BD` / `bn-IN`).

7. **System Settings Drawer**:
   - Slide-in glass configuration panel for Sensitivity presets (Low, Medium, High), Gentle Mode, sound toggles, volume sliders, voice alerts, vibration, and language.

8. **Live Telemetry Debug Panel [D]**:
   - Press **`D`** on keyboard to toggle live math inspector (raw vs compensated EAR, MAR, relative pitch, gaze ratios, FPS).
   - One-click "Copy Snapshot JSON" button.

9. **Unit Testing Suite (Vitest)**:
   - 51 pure unit tests covering calibration, PERCLOS, yawns, gaze, metrics, alert state machines, and the attention engine.

---

## 🏗️ Architecture & Folder Structure

```
FocusMateAI/ (Root Workspace)
├── backend/
│   ├── manage.py
│   ├── config/            # Django settings, urls, wsgi
│   ├── core/              # Health check endpoint & app config
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── api/client.js
│       ├── hooks/
│       │   ├── useCamera.js
│       │   ├── useFaceLandmarker.js
│       │   ├── useAttentionEngine.js
│       │   ├── useCalibration.js      # (Module 2)
│       │   └── useAlerts.js           # (Module 2)
│       ├── lib/
│       │   ├── metrics.js             # Updated with MAR & compensated EAR
│       │   ├── attentionEngine.js     # Updated master engine
│       │   ├── calibration.js         # (Module 2) Personal baselines & validation
│       │   ├── perclos.js             # (Module 2) 60s sliding window & microsleep
│       │   ├── yawn.js                # (Module 2) MAR & 1.5s filter
│       │   ├── gaze.js                # (Module 2) Iris gaze tracking
│       │   ├── alertManager.js        # (Module 2) 3-tier escalation & audio
│       │   ├── sensitivity.js         # (Module 2) Presets & settings
│       │   ├── storage.js             # (Module 2) Safe localStorage wrapper
│       │   ├── constants.js
│       │   └── __tests__/             # (Module 2) Vitest unit tests (51 tests)
│       │       ├── calibration.test.js
│       │       ├── perclos.test.js
│       │       ├── yawn.test.js
│       │       ├── gaze.test.js
│       │       ├── metrics.test.js
│       │       ├── alertManager.test.js
│       │       └── attentionEngine.test.js
│       ├── components/
│       │   ├── BackgroundFX.jsx
│       │   ├── CameraHUD.jsx           # Updated with Reading chip & Gaze
│       │   ├── StatusOrb.jsx           # Updated with Fatigue ring & Bengali subtitle
│       │   ├── MetricCard.jsx          # Updated with PERCLOS & Yawns
│       │   ├── ControlBar.jsx          # Updated with Reading mode & Settings gear
│       │   ├── PermissionGate.jsx
│       │   ├── CalibrationWizard.jsx   # (Module 2) Full-screen guided modal
│       │   ├── AlertOverlay.jsx        # (Module 2) Multi-level animated alerts
│       │   ├── FatigueMeter.jsx        # (Module 2) Neon PERCLOS gauge
│       │   ├── GazeIndicator.jsx       # (Module 2) Crosshair radar
│       │   ├── SettingsPanel.jsx       # (Module 2) Cyber drawer
│       │   └── DebugPanel.jsx          # (Module 2) Telemetry inspector [D]
│       └── styles/index.css
├── docs/
│   ├── MODULE_1_BANGLA.md             # Module 1 Bengali technical guide
│   └── MODULE_2_BANGLA.md             # Module 2 Bengali comprehensive documentation
└── README.md
```

---

## 🚀 Running the Project

### 1. Backend Server (Django @ port 8000)

```powershell
# Navigate into backend directory
cd backend

# Create and activate virtual environment
python -m venv venv
.\venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run database migrations
python manage.py migrate

# Start backend server
python manage.py runserver
```

Verify backend health check:
```bash
curl http://localhost:8000/api/health/
# Returns: {"status": "ok", "service": "FocusMate AI", "module": 1}
```

---

### 2. Frontend Application (Vite @ port 5173)

```powershell
# Navigate into frontend directory
cd frontend

# Install dependencies
npm install

# Run Vitest unit tests (51 tests)
npm run test

# Run Vite development server
npm run dev
```

Open `http://localhost:5173` in your browser.

---

### 3. Verification & Testing

#### Running Unit Tests
```bash
cd frontend
npm run test
```
All 7 test suites pass with 100% code coverage across pure logic modules:
```
 ✓ src/lib/__tests__/yawn.test.js (5 tests)
 ✓ src/lib/__tests__/metrics.test.js (10 tests)
 ✓ src/lib/__tests__/gaze.test.js (5 tests)
 ✓ src/lib/__tests__/alertManager.test.js (5 tests)
 ✓ src/lib/__tests__/perclos.test.js (7 tests)
 ✓ src/lib/__tests__/calibration.test.js (13 tests)
 ✓ src/lib/__tests__/attentionEngine.test.js (6 tests)
 Test Files  7 passed (7)
      Tests  51 passed (51)
```

#### Running Production Build
```bash
cd frontend
npm run build
```
Creates production bundle in `dist/` with 0 build errors.

---

## 📖 Bengali Documentation
For complete technical details, formulas, state machines, and configuration options in Bengali, read:
- [MODULE_2_BANGLA.md](docs/MODULE_2_BANGLA.md)
- [MODULE_1_BANGLA.md](docs/MODULE_1_BANGLA.md)
