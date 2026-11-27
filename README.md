# FocusMate AI 🧠⚡ (Production Ready - Module 10)

> **"Your AI study mate that keeps you awake and focused."**

FocusMate AI is a production-ready, real-time attention, drowsiness, and fatigue detection web application designed specifically for students. It monitors focus, posture, and alertness during study sessions, provides smart, non-annoying cognitive feedback, seamlessly integrates with a Pomodoro timer, saves study history securely, delivers deep visual study analytics, rewards consistent effort through a healthy gamification layer, provides private AI coaching debriefs, runs completely offline as an installable PWA, and includes a zero-network Chrome/Edge companion extension to combat digital web distractions.

---

## 🔒 Non-Negotiable Privacy Guarantees

- **100% On-Device Vision Engine:** Video, camera frames, and facial landmarks **NEVER leave your browser RAM**.
- **Zero Third-Party Trackers:** No runtime Google Analytics, Meta Pixel, Hotjar, or external CDN scripts embedded.
- **Zero-Network Browser Extension:** The companion extension operates under `connect-src 'none'`. It makes zero outbound network requests and cannot send browsing data anywhere.
- **Domain-Level Privacy:** Only eTLD+1 domains are categorized locally. Full URLs, paths, search queries, page titles, and form inputs are never accessed, captured, or stored.
- **Strict Server Privacy Boundary:** The Django REST API strictly forbids domain names; any payload containing domain or URL fields is immediately rejected with a 400 validation error. Only aggregate durations and event counts are recorded.
- **Privacy-Gated AI Coaching:** Coach debrief prompts strip all student names, emails, raw questions, and facial coordinates before contacting LLMs.
- **PII-Free Logging:** Server logs mask client IP addresses (SHA-256 hashed prefix) and redact authorization tokens and request payloads.
- **COPPA & Minor Protection:** Minimum age verification (13+) enforced at registration; under-13 usage supported under parent-supervised guest mode.

---

## ✨ Features & Capabilities (Modules 1–10)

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
9. **Companion Browser Extension (Module 10):**
   - Standalone Manifest V3 Chrome & Edge extension (`extension/`) to gently combat off-task web distraction.
   - **Zero-Network Invariant:** Hardened `connect-src 'none'` CSP; guaranteed 0 outbound network requests.
   - **Local Accounting & Nudges:** Gap-clamped active tab accounting, subtle badge status, gentle desktop notifications, and a reflective pause interstitial with configurable snooze/take-a-break actions.
   - **Attention Engine Integration:** Correlates background web tab activity with camera gaze state to detect hidden off-task distractions.
   - **Web Analytics & Parity:** Server `/api/v1/analytics/web/` endpoint and IndexedDB `computeWebAnalytics` client engine providing deep off-task ratios, top domains, switching rates, and deterministic insights.
   - **Gamification Rewards:** Quests (`CLEAN_BROWSER_SESSION`) and badges (`CLEAN_BROWSER`, `TAB_TAMER`) rewarding disciplined browsing without punitive deductions.
10. **Premium Passes & Hosted Checkout (Module 11):**
    - Non-predatory Study Passes (`MockGateway`, `SSLCommerz`, `bKash`, lazy-loaded `Stripe`) with zero card/CVV storage and runtime invariants protecting `NEVER_PAYWALLED_FEATURES`.
11. **B2B Organization & Classroom Dashboard (Module 12):**
    - Institution portal (`/org/*`) and student classrooms (`/app/classes/*`) with K-Anonymity ($K \ge 5$) cohort suppression, 3-tier student consent, mandatory staff TOTP 2FA, immutable `ViewAudit` logs, and institution seat licenses.
12. **Smart Task Planner (Module 13):**
    - Interactive tasks, subtasks, checklists, List & Kanban views (`/app/tasks`), task-to-session focus tracking, deadline reminders, and AI Coach task prioritization.
13. **Smart Scheduling & Calendar Integration (Module 14):**
    - Productivity DNA-driven weekly schedule generator (`/app/schedule`), Google Calendar & Outlook OAuth 2.0 sync with Fernet-encrypted tokens, conflict detection, and `.ics` import/export.
14. **Ambient Sounds Engine (Module 15):**
    - 11 procedural Web Audio API soundscapes with multi-track mixing, presets, favorites, smooth gain fading, and Pomodoro break ducking/pausing.
15. **Advanced Custom Themes (Module 16):**
    - Centralized CSS-variable design tokens supporting Cyber Dark, Light Paper, Synthwave, Warm Sepia, and Low-Power Monochrome with `cosmetic_themes` entitlement enforcement.
16. **Multi-Profile Support (Module 17):**
    - Independent student profiles under a single authorized account with server-enforced `X-FocusMate-Profile-Id` IDOR protection, isolated sessions/tasks/schedules, and Parent summary controls.
17. **Final Integration & Production QA (Module 18):**
    - Full cross-module integration tests, security/performance audit, bundle budget verification, and module documentation (`docs/modules/MODULE_13..18_*.md`).

---

## 🏗️ Architecture & Project Structure

```
FocusMateAI/
├── backend/
│   ├── config/settings/       # Split settings: base.py, dev.py, test.py, prod.py
│   ├── accounts/              # Custom user, device sessions, verification & reset tokens
│   ├── core/                  # Ops probes, AppConfig, client errors, feedback, middleware
│   ├── studies/               # Study sessions, discrete events, ingest API, web accounting
│   ├── analytics/             # Server aggregates, chronotypes, web analytics, insights
│   ├── gamification/          # XP, levels, streaks, badges, daily quests
│   ├── coach/                 # AI Coach provider adapter, safety pre-filter
│   ├── Dockerfile             # Multi-stage production container (UID 10001 non-root)
│   └── requirements.txt
├── extension/                 # Chrome/Edge Manifest V3 Companion Extension
│   ├── manifest.json          # MV3 manifest with connect-src 'none' & externally_connectable
│   ├── src/background/        # Service worker, eTLD+1 domain parsing, accounting, nudges
│   ├── src/popup/             # Quick status popup with toggle & stats
│   ├── src/options/           # Category overrides, whitelist, retention & data purge
│   ├── src/interstitial/      # Gentle pause screen on prolonged off-task browsing
│   └── test/                  # Extension test suite & zero-network static scanner
├── frontend/
│   ├── src/
│   │   ├── components/        # Cockpit, Pomodoro, alerts, feedback, extension UI cards
│   │   ├── pages/             # LandingPage, Cockpit, Dashboard, Achievements, Legal
│   │   ├── lib/               # Attention engine, calibration, analytics, extension bridge
│   │   └── hooks/             # Attention engine, camera lifecycle, useExtension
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

### 4. Extension Setup (Chrome / Edge)
1. Open `chrome://extensions` (or `edge://extensions`) in your browser.
2. Enable the **Developer mode** toggle in the top-right corner.
3. Click **Load unpacked** and select the `FocusMateAI/extension` folder.
4. Pin the **FocusMate Companion** icon to your toolbar.
5. In FocusMate AI Web app (http://localhost:5173), navigate to **Settings > Browser Companion** to verify handshake connection.

---

## 🧪 Testing & Verification

### Run Django Backend Test Suite
```bash
python backend/manage.py test accounts analytics coach gamification studies core --settings=config.settings.test
```
*Result: 86 tests passed, 0 failures (100% pass rate).*

### Run Frontend & Extension Test Suite
```bash
npm --prefix frontend run test -- --run
```
*Result: 149 tests passed across 31 suites (including extension unit & zero-network tests, 100% pass rate).*

### Verify Zero-Network Extension Invariant
```bash
npx vitest run extension/test/zeroNetworkScan.test.js
```
*Result: 0 network calls (fetch/XHR/WebSocket/external CDN), CSP `connect-src 'none'` verified.*

### Run Quality & Performance Gates
```bash
# Check i18n key consistency
npm --prefix frontend run i18n:check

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
- **Extension on Chrome Web Store / Edge Add-ons:** See [docs/EXTENSION_PUBLISH_BANGLA.md](file:///d:/KnowledgeVault/Project/FocusMateAI/docs/EXTENSION_PUBLISH_BANGLA.md) for automated packaging and submission steps.
- **Docker Compose:** Spin up a complete prod-like environment locally:
  ```bash
  docker compose -f docker-compose.prod-like.yml up --build
  ```

For detailed step-by-step instructions in Bengali, see [docs/DEPLOY_GUIDE_BANGLA.md](file:///d:/KnowledgeVault/Project/FocusMateAI/docs/DEPLOY_GUIDE_BANGLA.md).

---

## 📚 Documentation Index

- [docs/MODULE_10_BANGLA.md](file:///d:/KnowledgeVault/Project/FocusMateAI/docs/MODULE_10_BANGLA.md) — Chrome/Edge Companion Extension technical architecture & guide in Bengali.
- [docs/EXTENSION_PUBLISH_BANGLA.md](file:///d:/KnowledgeVault/Project/FocusMateAI/docs/EXTENSION_PUBLISH_BANGLA.md) — Packaging and publishing manual for Chrome Web Store & Edge Add-ons.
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
