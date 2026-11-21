# FocusMate AI 🧠⚡ (Production Ready - Module 8)

> **"Your AI study mate that keeps you awake and focused."**

FocusMate AI is a production-ready, real-time attention, drowsiness, and fatigue detection web application designed specifically for students. It monitors focus, posture, and alertness during study sessions, provides smart, non-annoying cognitive feedback, seamlessly integrates with a Pomodoro timer, saves study history securely, delivers deep visual study analytics, rewards consistent effort through a healthy gamification layer, provides private AI coaching debriefs, and runs completely offline as an installable PWA.

---

## 🔒 Non-Negotiable Privacy Guarantees

- **100% On-Device Vision Engine:** Video, camera frames, and facial landmarks **NEVER leave your browser RAM**.
- **Zero Third-Party Trackers:** No runtime Google Analytics, Meta Pixel, Hotjar, or external CDN scripts embedded.
- **Privacy-Gated AI Coaching:** Coach debrief prompts strip all student names, emails, raw questions, and facial coordinates before contacting LLMs.
- **PII-Free Logging:** Server logs mask client IP addresses (SHA-256 hashed prefix) and redact authorization tokens and request payloads.
- **COPPA & Minor Protection:** Minimum age verification (13+) enforced at registration; under-13 usage supported under parent-supervised guest mode.

---

## ✨ Features & Capabilities (Modules 1–8)

1. **In-Browser Vision Detection (Modules 1 & 2):**
   - MediaPipe FaceLandmarker running on WebAssembly & WebGL.
   - Real-time EAR (Eye Aspect Ratio), MAR (Mouth Aspect Ratio), iris gaze tracking, and PERCLOS.
   - Personalized 3-second calibration and Reading/Writing posture compensation mode.
2. **Session Recording & Offline Storage (Module 3):**
   - IndexedDB local storage with offline queue and automatic cloud sync.
   - Guest mode allows complete study functionality without account registration.
   - HttpOnly JWT refresh token cookies with rotation and blacklist invalidation.
3. **Immersive Analytics Dashboard (Module 4):**
   - 100% mathematical parity between server-side Python aggregates and client-side JavaScript aggregates.
   - Weighted Focus Score authority, 24-hour chronotype focus windows, 7×24 heatmap, and GitHub-style activity grid.
   - Single-session deep dive with horizontal SVG timeline strip decoding runs of `FRDZA`.
4. **Smart Pomodoro & Gamification (Module 5):**
   - Focus blocks split automatically into discrete study sessions; camera releases on break.
   - XP math, 1-100 level progression, streaks with freeze mechanics, daily quests, and 25 achievement badges.
   - In-browser high-resolution PNG share card generator.
5. **Live Circles & Study Rooms (Module 6):**
   - Low-bandwidth study circles and real-time live rooms powered by Django Channels & WebSockets.
   - Weekly circle leaderboards and parent digest link generation.
6. **AI Coach, Localization & PWA (Module 7):**
   - Private AI study debriefs, weekly study plan, and safety-gated Q&A.
   - Crisis helpline pre-filter for student mental wellbeing.
   - Complete Bengali localization with zero layout breakage.
   - PWA with self-hosted MediaPipe models and phone Desk Stand mode.
7. **Production Readiness, Security Hardening & Ops (Module 8):**
   - Full account lifecycle: email verification, password reset, brute-force lockout, and device session management.
   - Split settings architecture (`dev`, `test`, `prod`) with environment router.
   - Observability probes (`/api/health/`, `/api/ready/`, `/api/version/`, `/api/v1/config/`).
   - Client error deduplication and alert accuracy feedback chip ("Was this alert wrong?").
   - Automated database backup and restore verification drills.
   - Animated public landing page and comprehensive transparency legal pages (`/privacy`, `/terms`, `/safety`).
   - Performance budget enforcement: App chunk 340 KB (< 350 KB), CSS 86 KB (< 120 KB).
8. **Optional On-Device Phone Detection (Module 9):**
   - In-browser TensorFlow Lite object detector using `@mediapipe/tasks-vision` ObjectDetector with `efficientdet_lite0.tflite`.
   - Strict privacy: Runs 100% on-device in WebAssembly/WebWorker. Zero camera frames or images transmitted or saved.
   - Opt-in default OFF with first-time educational consent dialog.
   - Non-punitive: Phone use gently informs AttentionEngine but never deducts XP, resets streaks, or reduces Focus Score.
   - Adaptive cadence (3 Hz desktop, 1-2 Hz under load/battery), IoU + centroid tracking, and false alarm mitigations (aspect ratio, face overlap).
   - "Phone Allowed" temporary exemption modes for music, calls, study timers, or emergencies.
   - Deep analytics (hour-by-hour breakdown, subject links) and phone-free quests & badges (`PHONE_FREE_FOCUS`, `POCKET_PRO`).
   - Architectural isolation: Phone usage data is strictly forbidden from circles, public leaderboards, parent reports, and share cards.

---

## 🏗️ Architecture & Project Structure

```
FocusMateAI/
├── backend/
│   ├── config/settings/       # Split settings: base.py, dev.py, test.py, prod.py
│   ├── accounts/              # Custom user, device sessions, verification & reset tokens
│   ├── core/                  # Ops probes, AppConfig, client errors, feedback, middleware
│   ├── studies/               # Study sessions, discrete events, ingest API
│   ├── analytics/             # Server aggregates, chronotypes, parity tests
│   ├── gamification/          # XP, levels, streaks, badges, daily quests
│   ├── coach/                 # AI Coach provider adapter, safety pre-filter
│   ├── Dockerfile             # Multi-stage production container (UID 10001 non-root)
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/        # Cockpit, Pomodoro, alerts, feedback, device sessions
│   │   ├── pages/             # LandingPage, Cockpit, Dashboard, Achievements, Legal
│   │   ├── lib/               # Attention engine, calibration, analytics, gamification
│   │   └── hooks/             # Attention engine, camera lifecycle, wake lock
│   ├── e2e/                   # Playwright end-to-end specifications
│   ├── vercel.json            # Strict CSP, security headers, SPA rewrite rules
│   └── vite.config.js         # Manual chunks, PWA service worker, visualizer
├── scripts/
│   ├── check_bundle_size.mjs  # Verifies asset sizes against performance budgets
│   ├── check_headers.mjs      # Validates CSP and security headers
│   ├── check_legal_placeholders.mjs # Verifies legal company metadata
│   ├── backup_db.sh / restore_db.sh # Postgres backup and restore automation
│   └── loadtest/              # REST smoke test and WebSocket load generator
├── docker-compose.prod-like.yml # Full local production stack (Postgres, Redis, Web, Mailpit)
├── render.yaml                # Render.com blueprint (Web, Postgres, Redis, Cron)
└── docs/                      # Comprehensive documentation and guides (Bengali & English)
```

---

## 🚀 Local Quickstart

### 1. Prerequisites
- Python 3.11+
- Node.js 20+
- SQLite (for dev) or PostgreSQL (for prod-like)

### 2. Backend Setup
```bash
# Navigate to backend and create virtual environment
cd backend
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run migrations and seed demo data
python manage.py migrate
python manage.py seed_demo

# Start development server (runs at http://127.0.0.1:8000)
python manage.py runserver
```

### 3. Frontend Setup
```bash
# Navigate to frontend and install dependencies
cd frontend
npm install

# Start Vite dev server (runs at http://localhost:5173)
npm run dev
```

---

## 🧪 Testing & Verification

### Run Django Backend Test Suite
```bash
python backend/manage.py test accounts analytics coach gamification studies core --settings=config.settings.test
```
*Result: 78 tests passed, 0 failures (100% pass rate).*

### Run Frontend Unit Tests
```bash
npm --prefix frontend run test -- --run
```
*Result: 101 tests passed across 20 suites (100% pass rate).*

### Run Quality & Performance Gates
```bash
# Build frontend distribution
npm --prefix frontend run build

# Verify bundle budget
node scripts/check_bundle_size.mjs

# Verify security headers
node scripts/check_headers.mjs

# Verify legal placeholders
node scripts/check_legal_placeholders.mjs
```

### Run REST Smoke Load Test
```bash
node scripts/loadtest/rest_smoke.mjs --url http://127.0.0.1:8000 --concurrency 10 --requests 100
```

---

## 🚢 Production Deployment

- **Backend on Render:** Connect repository to Render Blueprints using `render.yaml`.
- **Frontend on Vercel:** Connect `frontend/` directory to Vercel using `vercel.json`.
- **Docker Compose:** Spin up a complete prod-like environment locally:
  ```bash
  docker compose -f docker-compose.prod-like.yml up --build
  ```

For detailed step-by-step instructions in Bengali, see [docs/DEPLOY_GUIDE_BANGLA.md](file:///d:/KnowledgeVault/Project/FocusMateAI/docs/DEPLOY_GUIDE_BANGLA.md).

---

## 📚 Documentation Index

- [docs/MODULE_8_BANGLA.md](file:///d:/KnowledgeVault/Project/FocusMateAI/docs/MODULE_8_BANGLA.md) — Complete Module 8 technical architecture and implementation in Bengali.
- [docs/DEPLOY_GUIDE_BANGLA.md](file:///d:/KnowledgeVault/Project/FocusMateAI/docs/DEPLOY_GUIDE_BANGLA.md) — Production deployment guide for Render and Vercel.
- [docs/RUNBOOK.md](file:///d:/KnowledgeVault/Project/FocusMateAI/docs/RUNBOOK.md) — Operations, incident response playbooks, and disaster recovery.
- [docs/CRON.md](file:///d:/KnowledgeVault/Project/FocusMateAI/docs/CRON.md) — Scheduled management commands and cleanup jobs.
- [docs/QA_MATRIX.md](file:///d:/KnowledgeVault/Project/FocusMateAI/docs/QA_MATRIX.md) — Browser, hardware, and automated test matrix.
- [docs/BETA_PLAN_BANGLA.md](file:///d:/KnowledgeVault/Project/FocusMateAI/docs/BETA_PLAN_BANGLA.md) — Closed beta plan, onboarding, and feedback cycle.
- [docs/LAUNCH_CHECKLIST.md](file:///d:/KnowledgeVault/Project/FocusMateAI/docs/LAUNCH_CHECKLIST.md) — Production launch readiness checklist.

---

## 📄 License & Credits
Licensed under the MIT License. See [Open Source Credits](file:///d:/KnowledgeVault/Project/FocusMateAI/frontend/src/pages/legal/OpenSourceCreditsPage.jsx) for all third-party libraries.
