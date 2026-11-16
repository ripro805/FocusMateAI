# FocusMate AI 🧠⚡ (Module 3)

> **"Your AI study mate that keeps you awake and focused."**

FocusMate AI is a futuristic real-time attention, drowsiness, and fatigue detection web application designed specifically for students. It monitors focus, posture, and alertness during study sessions and provides smart, non-annoying cognitive feedback while saving study history securely.

---

## 🔒 Core Privacy Guarantee
**Video, camera frames, and facial landmarks NEVER leave your browser.**  
All facial landmark detection, iris gaze tracking, eye aspect ratio (EAR), and head pose estimation execute **100% client-side** using `@mediapipe/tasks-vision` (WebAssembly & WebGL GPU acceleration). The backend REST API server receives only high-level aggregated study statistics (seconds spent in each state, blink/yawn counts, and discrete events).

---

## ✨ What's New in Module 3

1. **Custom User Authentication & Student Profile**:
   - `accounts.User(AbstractUser)` with unique email as `USERNAME_FIELD` (standard username removed).
   - Auto-created `Profile` (display name, language `'bn'/'en'`, timezone, daily goal minutes, validated settings JSON).
   - `CalibrationProfile` storing validated numeric baselines (open/closed EAR, posture offsets).

2. **Academic Study Data Models (`studies`)**:
   - `Subject`: User-scoped study subjects (Physics, Chemistry, Math, etc.) with hex colors and max 30 subjects per user limit.
   - `StudySession`: UUID primary key, `client_id` for idempotent creates, duration (30s to 12h), exact time breakdown (focused, reading, distracted, drowsy, away), longest streak, blinks, yawns, microsleeps, PERCLOS, alerts, and 10-second bucket character timeline (`FRDZA`).
   - `SessionEvent`: Discrete event log capped at 500 events per session (`yawn`, `microsleep`, `alert_l1/l2/l3`, `mode_reading_on/off`, `break_suggested`, `tab_hidden/visible`).

3. **Strict Server-Side Validation Authority**:
   - Server validates `ended_at > started_at` and duration sanity.
   - State duration sum must balance within 5% or 10s of total duration.
   - Server recomputes `focus_score = round((focused + reading) / duration * 100, 1)`, ignoring client manipulation.
   - Timeline format strictly validated against $\text{ceil}(\text{duration} / 10) \pm 2$ buckets containing only `{'F', 'R', 'D', 'Z', 'A'}`.

4. **Security & SimpleJWT Cookie Architecture**:
   - Short-lived Access Token (15 min) stored **purely in frontend memory** (immune to XSS storage theft).
   - Long-lived Refresh Token (14 days) stored in an **`HttpOnly` cookie** restricted to `path=/api/v1/auth/` with `SameSite=Lax`.
   - Token rotation on every refresh and blacklisting on logout.
   - DRF Throttling: Anon 30/min, User 120/min, Auth Scope 10/min.
   - Uniform exception format: `{"error": {"code": "...", "message": "...", "fields": {...}}}`.
   - Strict cross-user data isolation (User A receives `404 Not Found` for User B's resources, never 403).

5. **Zero-Dependency Offline-First Pipeline (IndexedDB)**:
   - Minimal promise-based wrapper (`lib/idb.js`) with 3 object stores: `queue`, `drafts`, `guestSessions`.
   - Pure JS `SessionRecorder` tracking elapsed state deltas, 10s timeline characters, and discrete events.
   - Crash Recovery: Active session draft autosaved every 30s to IndexedDB; prompts student to recover if browser closes unexpectedly.
   - Background Sync Worker with exponential backoff (2s, 8s, 30s, 120s), online event listeners, and visibility change triggers.
   - Bulk Sync (`POST /api/v1/sessions/bulk/`) returning `HTTP 207 Multi-Status`.
   - Seamless Guest Mode: Use without login; prompt to import local sessions into cloud account upon registration.

6. **Interactive UI/UX Enhancements**:
   - `AuthModal`: Bilingual sign-in/register modal with cyber glow aesthetics.
   - `AccountMenu`: User avatar dropdown with profile edit, history, password change, data export, and account deletion.
   - `SubjectPicker`: Choose or create study subject right next to the Start Session button.
   - `SessionSummary`: Modal report displayed immediately upon ending a session with focus score, timeline visualizer, and notes editor.
   - `SyncBadge`: Live status pill (Cloud Synced / Syncing / Offline / Guest Mode).
   - `HistoryList`: Full study log with inline notes editing and one-click CSV / JSON export.

---

## 🏗️ Architecture & Folder Structure

```
FocusMateAI/ (Root Workspace)
├── backend/
│   ├── manage.py
│   ├── config/            # Django settings (JWT, CORS, OpenAPI, Throttling), urls
│   ├── accounts/          # Custom User, Profile, CalibrationProfile, SimpleJWT auth
│   ├── studies/           # Subject, StudySession, SessionEvent, Bulk 207 sync, CSV export
│   ├── core/              # Health check endpoint & custom exception handler
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── index.html
│   └── src/
│       ├── main.jsx       # AuthProvider & SyncProvider wrapper
│       ├── App.jsx        # Master cockpit with Module 3 integrations
│       ├── api/
│       │   ├── client.js   # In-memory access token, 401 refresh rotation, fetch wrapper
│       │   ├── auth.js     # Auth & profile endpoints
│       │   ├── subjects.js # Academic subject CRUD
│       │   └── sessions.js # Study session CRUD & bulk sync
│       ├── context/
│       │   ├── AuthContext.jsx # User auth lifecycle & guest migration
│       │   └── SyncContext.jsx # Live sync state & session saving
│       ├── hooks/
│       │   ├── useCamera.js
│       │   ├── useFaceLandmarker.js
│       │   ├── useAttentionEngine.js
│       │   ├── useCalibration.js
│       │   ├── useAlerts.js
│       │   ├── useOnlineStatus.js
│       │   └── useSessionRecorder.js # Crash draft auto-save & timeline generator
│       ├── lib/
│       │   ├── idb.js              # Native promise IndexedDB store
│       │   ├── sessionRecorder.js  # Pure session telemetry tracker
│       │   ├── payloadBuilder.js   # Payload constructor & strict balance validator
│       │   ├── syncQueue.js        # Offline worker with exponential backoff
│       │   ├── metrics.js
│       │   ├── attentionEngine.js
│       │   ├── calibration.js
│       │   ├── perclos.js
│       │   ├── yawn.js
│       │   ├── gaze.js
│       │   ├── alertManager.js
│       │   ├── sensitivity.js
│       │   └── constants.js
│       └── components/
│           ├── AuthModal.jsx            # (Module 3)
│           ├── AccountMenu.jsx          # (Module 3)
│           ├── SubjectPicker.jsx        # (Module 3)
│           ├── SyncBadge.jsx            # (Module 3)
│           ├── SessionSummary.jsx       # (Module 3)
│           ├── HistoryList.jsx          # (Module 3)
│           ├── DraftRecoveryPrompt.jsx  # (Module 3)
│           ├── ControlBar.jsx
│           ├── CameraHUD.jsx
│           ├── StatusOrb.jsx
│           ├── MetricCard.jsx
│           └── SettingsPanel.jsx
├── docs/
│   ├── MODULE_1_BANGLA.md
│   ├── MODULE_2_BANGLA.md
│   └── MODULE_3_BANGLA.md     # Comprehensive Bengali technical guide
└── README.md
```

---

## 🚀 Quick Start Guide

### 1. Backend Setup (Django + DRF)

```bash
# Navigate to backend directory
cd backend

# Create virtual environment (optional but recommended)
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run database migrations
python manage.py migrate

# Seed 30+ realistic demo study sessions
python manage.py seed_demo
# Seed account created: demo@focusmate.local / DemoPass123!

# Start Django development server (runs on port 8000)
python manage.py runserver 0.0.0.0:8000
```

Verify backend health:
```bash
curl http://localhost:8000/api/health/
# Output: {"status":"ok","service":"FocusMate AI","module":1}
```

Interactive OpenAPI Swagger UI:
- Open `http://localhost:8000/api/v1/docs/` in your browser.

---

### 2. Frontend Setup (React + Vite)

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start Vite development server (runs on port 5173)
npm run dev
```

Open `http://localhost:5173` in Google Chrome or Microsoft Edge.

---

## 🧪 Running Tests

### Backend Test Suite (Django):
```bash
python backend/manage.py test accounts studies core
# 19 tests, 100% passing
```

### Frontend Test Suite (Vitest):
```bash
cd frontend
npm run test
# 11 test suites, 69 unit tests, 100% passing
```

### Production Bundle Build:
```bash
cd frontend
npm run build
# Production build output generated in frontend/dist/
```

---

## 📚 Technical Documentation in Bengali
Detailed architecture, database models, security decisions, and offline sync mechanics are documented in:
- [docs/MODULE_1_BANGLA.md](file:///d:/KnowledgeVault/Project/FocusMateAI/docs/MODULE_1_BANGLA.md)
- [docs/MODULE_2_BANGLA.md](file:///d:/KnowledgeVault/Project/FocusMateAI/docs/MODULE_2_BANGLA.md)
- [docs/MODULE_3_BANGLA.md](file:///d:/KnowledgeVault/Project/FocusMateAI/docs/MODULE_3_BANGLA.md)
