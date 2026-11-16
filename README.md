# FocusMate AI 🧠⚡

> **"Your AI study mate that keeps you awake and focused."**

FocusMate AI is a futuristic real-time attention and drowsiness detection web application designed specifically for students. It monitors focus, posture, and alertness during study sessions and provides immediate cognitive feedback.

---

## 🔒 Core Privacy Guarantee
**Video NEVER leaves your browser.**  
All facial landmark detection, eye aspect ratio (EAR) analysis, and head pose estimation execute **100% client-side** using `@mediapipe/tasks-vision` (WebAssembly & WebGL GPU acceleration). The backend server never receives raw video, frames, or biometric footage.

---

## 🏗️ Architecture (Module 1)

- **Frontend**: React (Vite) + Tailwind CSS + Framer Motion (JavaScript). Cyberpunk/sci-fi glassmorphism UI.
- **Client-Side AI**: Google `@mediapipe/tasks-vision` (`FaceLandmarker` with automatic GPU-to-CPU fallback).
- **Attention Engine**: Pure JS duration-based state machine with 5-frame moving average smoothing.
- **Backend**: Python Django + Django REST Framework + `django-cors-headers` (port `8000`), SQLite.
- **Module 1 Scope**: Real-time camera HUD, face mesh overlay, EAR & head pose telemetry, cognitive Status Orb, focus score gauge, 60s timeline, privacy mode, and backend health check endpoint.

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
│       │   └── useAttentionEngine.js
│       ├── lib/
│       │   ├── metrics.js
│       │   ├── attentionEngine.js
│       │   └── constants.js
│       ├── components/
│       │   ├── BackgroundFX.jsx
│       │   ├── CameraHUD.jsx
│       │   ├── StatusOrb.jsx
│       │   ├── MetricCard.jsx
│       │   ├── ControlBar.jsx
│       │   └── PermissionGate.jsx
│       └── styles/index.css
├── docs/
│   └── MODULE_1_BANGLA.md  # Comprehensive Bengali technical guide
└── README.md
```

---

## 🚀 Quickstart Guide

### 1. Backend Setup & Run (Django @ port 8000)

#### On Windows (PowerShell or Command Prompt):
```powershell
# Navigate into backend directory
cd backend

# Create and activate Python virtual environment
python -m venv venv
.\venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run database migrations
python manage.py migrate

# Start backend server on port 8000
python manage.py runserver
```

#### On macOS / Linux:
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Verify backend health check in your browser or curl:
```bash
curl http://localhost:8000/api/health/
# Returns: {"status": "ok", "service": "FocusMate AI", "module": 1}
```

---

### 2. Frontend Setup & Run (Vite @ port 5173)

Open a **second terminal**:

#### On Windows / macOS / Linux:
```bash
# Navigate into frontend directory
cd frontend

# Install Node dependencies
npm install

# Start Vite development server
npm run dev
```

Open your browser at **[http://localhost:5173](http://localhost:5173)**.

---

## 🧪 Acceptance Criteria & Features Verification

1. **Backend Connectivity**:
   - On page load, the top right badge displays **"Backend connected"** with a pulsing green indicator (fetched from `GET /api/health/`).
2. **Camera & Face Mesh**:
   - Click **"Start Session"**. The browser requests camera permission.
   - 640x480 mirrored video feed activates inside the futuristic HUD frame with corner brackets and a scanning laser line.
   - Neon mesh lines (eyes, eyebrows, face oval, lips) align precisely over the face.
3. **Real-time Cognitive Attention States**:
   - **Focused (Green Pulsing Orb)**: Normal looking at the screen with open eyes (`EAR > 0.20`).
   - **Drowsy Alert (Rapid Red Pulsing Orb)**: Close eyes for **> 1.5 seconds**. The orb pulses urgently in bright red.
   - **Distracted (Amber Flickering Orb)**: Turn head left or right (> 25°) or look away for **> 3.0 seconds**.
   - **No Face**: If you step away from the camera for **> 2.0 seconds**, state triggers to Distracted.
4. **Privacy Mode**:
   - Toggle **"Privacy Mode: ON"** in the control bar. Real video feed is immediately hidden, showing **only the glowing cyber-mesh skeleton** on a dark backdrop.
5. **Telemetry Metrics**:
   - **Focus Score**: Circular animated SVG gauge updating smoothly.
   - **Focus Streak**: Counter of uninterrupted consecutive focused seconds.
   - **Natural Blinks**: Tracks normal closed-to-open transitions (<0.5s).
   - **EAR & Head Pose**: Live numeric values and threshold warning indicators.
   - **60s Timeline**: Color-coded rolling record of your focus history.
6. **Hardware & Rendering Performance**:
   - React `setState` is throttled to ~10 FPS (100ms) to guarantee **0% React lag**, while the canvas renders at a silky 60 FPS.
   - Automatic GPU delegate with seamless CPU fallback for full cross-device compatibility.
   - Fully responsive down to 390px mobile viewports.

---

## 📖 Comprehensive Documentation in Bengali
Detailed Bangla architectural explanations, mathematical derivations of EAR, parameter tuning guides, and troubleshooting steps are available in:  
**[`docs/MODULE_1_BANGLA.md`](docs/MODULE_1_BANGLA.md)**.
