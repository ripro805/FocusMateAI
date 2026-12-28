<div align="center">

<img src="frontend/public/logo.svg" alt="FocusMate AI Logo" width="92" height="92" />

# FocusMate AI

**Privacy-First, Real-Time AI Study & Productivity Platform (Modules 1–18)**

*"Your AI study mate that keeps you awake, organized, and deeply focused — with 100% on-device computer vision and zero webcam uploads."*

[![Live Frontend](https://img.shields.io/badge/Live_App-Vercel-06b6d4?style=for-the-badge&logo=vercel&logoColor=white)](https://focus-mate-ai-liard.vercel.app)
[![Backend API](https://img.shields.io/badge/Backend_API-Render-46e3b7?style=for-the-badge&logo=render&logoColor=0f172a)](https://focusmate-backend-oty3.onrender.com/api/health/)
[![API Docs](https://img.shields.io/badge/Swagger_Docs-OpenAPI_3-85ea2d?style=for-the-badge&logo=swagger&logoColor=0f172a)](https://focusmate-backend-oty3.onrender.com/api/v1/docs/)
[![Frontend Tests](https://img.shields.io/badge/Vitest-164%2F164_Passing-10b981?style=for-the-badge&logo=vitest&logoColor=white)](#-testing--verification)

[![React](https://img.shields.io/badge/React-18-61dafb?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5-646cff?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-3-38bdf8?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Django](https://img.shields.io/badge/Django-5-092e20?style=flat-square&logo=django&logoColor=white)](https://www.djangoproject.com)
[![DRF](https://img.shields.io/badge/Django_REST-3.14+-a30000?style=flat-square)](https://www.django-rest-framework.org)
[![MediaPipe](https://img.shields.io/badge/MediaPipe-WASM_Vision-00a8e8?style=flat-square)](https://developers.google.com/mediapipe)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169e1?style=flat-square&logo=postgresql&logoColor=white)](https://neon.tech)
[![Redis](https://img.shields.io/badge/Redis-Upstash-dc382d?style=flat-square&logo=redis&logoColor=white)](https://upstash.com)

</div>

---

## 🌐 Live Production Links

| Service | Platform | URL | Purpose |
| :--- | :--- | :--- | :--- |
| **Web Application (PWA)** | Vercel | [focus-mate-ai-liard.vercel.app](https://focus-mate-ai-liard.vercel.app) | React 18 SPA, On-Device Vision, Offline IndexedDB |
| **REST API Server** | Render | [focusmate-backend-oty3.onrender.com](https://focusmate-backend-oty3.onrender.com) | Django 5 + Gunicorn API, Auth, Sync, Billing, OAuth |
| **Health & Readiness** | Render | [`/api/health/`](https://focusmate-backend-oty3.onrender.com/api/health/) · [`/api/ready/`](https://focusmate-backend-oty3.onrender.com/api/ready/) | Live status, PostgreSQL & Redis connectivity checks |
| **Interactive API Docs** | Render | [`/api/v1/docs/`](https://focusmate-backend-oty3.onrender.com/api/v1/docs/) | OpenAPI 3 / Swagger UI schema explorer |

---

## 🏗️ System Architecture

### 1. Full-Stack & Cloud Deployment Architecture

```mermaid
flowchart TB
    subgraph Client["Client Browser (Zero Video Upload)"]
        direction TB
        CAM["Webcam Stream (Local RAM)"] --> MP["MediaPipe FaceLandmarker + EfficientDet Worker"]
        MP --> AE["AttentionEngine (EAR, PERCLOS, Gaze, Phone, Book)"]
        AE --> UI["React 18 Cockpit + Themes + Web Audio Engine"]
        EXT["Chrome/Edge MV3 Extension (connect-src 'none')"] --> AE
        UI --> IDB["IndexedDB Offline Sync Queue"]
    end

    subgraph Edge["Vercel Edge Network"]
        FE["Static Vite + PWA Bundle + Strict CSP"]
    end

    subgraph Backend["Render Web Service (Gunicorn + Django 5)"]
        API["DRF v1 API + SimpleJWT (HttpOnly Cookie + Bearer)"]
        AUTH["Accounts & Multi-Profile Isolation"]
        CORE["Studies, Analytics, Gamification, Tasks"]
        SCHED["Smart Scheduler + Fernet OAuth Tokens"]
        BILL["Billing Engine (SSLCommerz / bKash / Stripe)"]
        COACH["Privacy-Gated AI Coach Adapter"]
    end

    subgraph Data["Managed Cloud Data & External APIs"]
        PG[("Neon PostgreSQL")]
        RD[("Upstash Redis")]
        GCAL["Google Calendar / Outlook Graph"]
        LLM["Gemini / OpenAI / Groq"]
        PAY["SSLCommerz / bKash / Stripe"]
    end

    FE --> Client
    IDB -->|HTTPS CORS + Credentials| API
    API --> AUTH & CORE & SCHED & BILL & COACH
    AUTH & CORE & SCHED & BILL --> PG
    API --> RD
    SCHED --> GCAL
    COACH --> LLM
    BILL --> PAY
```

### 2. On-Device Attention & Drowsiness Decision Pipeline

```mermaid
flowchart LR
    V["Video Frame (Local RAM)"] --> FL["FaceLandmarker (478 Nodes)"]
    V --> OD["EfficientDet-Lite0 Worker (Phone & Book)"]
    FL --> M["EAR · MAR · Yaw · Pitch · Iris Gaze · 60s PERCLOS"]
    OD --> M
    M --> P1{"Drowsy? (EAR / PERCLOS / Microsleep / Nodding)"}
    P1 -->|Yes| S1["DROWSY Alert"]
    P1 -->|No| P2{"Distracted? (Phone / Off-Task Tab / Head / Gaze / No Book)"}
    P2 -->|Yes| S2["DISTRACTED"]
    P2 -->|No| P3{"Book + Downward Pitch or Manual?"}
    P3 -->|Yes| S3["FOCUSED (Reading Mode)"]
    P3 -->|No| S4["FOCUSED & Attentive"]
```

---

## 🔒 Non-Negotiable Privacy & Security Architecture

- **100% On-Device Vision:** Camera frames and facial landmarks never leave browser RAM; all inference executes in WebAssembly / WebGL / Web Workers.
- **Zero-Network Browser Extension:** Manifest V3 extension (`extension/`) enforces `connect-src 'none'` in CSP — guaranteed `0` outbound network calls.
- **Server-Side Privacy Boundary:** Backend ingest serializers reject any payload containing raw URLs or domain names (`400 Bad Request`).
- **Privacy-Gated AI Coach:** Student names, emails, and raw facial telemetry are stripped before calling external LLMs, backed by a crisis-helpline pre-filter.
- **Multi-Profile & B2B Isolation:** `X-FocusMate-Profile-Id` ownership enforcement prevents IDOR across student profiles, while B2B classrooms enforce K-Anonymity ($K \ge 5$), mandatory staff 2FA, and immutable `ViewAudit` logs.

---

## ✨ Complete Feature Matrix (Modules 1–18)

<details open>
<summary><strong>👁️ Modules 1–10: Vision Engine, Analytics, Gamification, AI Coach & Extension</strong></summary>

- **Modules 1–2 (Attention & Drowsiness):** Real-time EAR, MAR yawn detection, iris gaze tracking, 60s PERCLOS, nodding-off velocity detection, 3s personal calibration, Reading Mode, and biometric HUD mesh.
- **Module 3 (Offline Sync & Auth):** IndexedDB local persistence, offline sync queue, guest mode, and HttpOnly JWT refresh token rotation with Redis blacklisting.
- **Module 4 (Analytics Dashboard):** 100% Python ↔ JS parity, Weighted Focus Score, 24h chronotype windows, 7×24 weekday heatmap, GitHub-style calendar grid, and SVG timeline replay.
- **Module 5 (Pomodoro & Gamification):** Focus/break cycle automation, XP & Levels (1–100), streaks with freezes, daily quests, 25 achievement badges, and PNG share cards.
- **Module 6 (Study Circles & Live Rooms):** Low-bandwidth study circles, WebSocket live rooms, and parent digest links.
- **Module 7 (AI Coach, i18n & PWA):** Personalized AI study debriefs, weekly plans, safety pre-filter, full **English ↔ বাংলা** bilingual UI, and Desk Stand mode.
- **Module 8 (Production Ops):** Split settings (`dev`/`test`/`prod`), `/api/health/`, `/api/ready/`, `/api/version/`, email verification, and strict CSP.
- **Module 9 (On-Device Object Detection):** `EfficientDet-Lite0` Web Worker detects phone usage distractions and real book presence for auto Reading Mode.
- **Module 10 (Companion Extension):** Zero-network Chrome/Edge extension correlating off-task web tabs with gaze state.

</details>

<details>
<summary><strong>🚀 Modules 11–18: Billing, B2B Classrooms, Tasks, Scheduling, Audio, Themes & Multi-Profile</strong></summary>

- **Module 11 (Billing & Passes):** `SSLCommerz`, `bKash`, `Stripe`, and `MockGateway` hosted checkouts with `NEVER_PAYWALLED_FEATURES` runtime invariants.
- **Module 12 (B2B Organization & Classrooms):** Institution portal (`/org/*`), classroom halls (`/app/classes/*`), K-Anonymity ($K \ge 5$), 3-tier student consent, mandatory 2FA, and seat licensing.
- **Module 13 (Smart Task Planner):** Tasks, subtasks, persistent checklists, List & Kanban boards (`/app/tasks`), task-to-session linking, and deadline reminders.
- **Module 14 (Smart Scheduling & Calendar):** Productivity DNA weekly schedule generator (`/app/schedule`), Google Calendar & Outlook OAuth 2.0 (Fernet-encrypted tokens), conflict detection, and `.ics` import/export.
- **Module 15 (Ambient Sounds Engine):** 11 procedural Web Audio API soundscapes (Rain, Heavy Rain, Forest, Ocean, Fireplace, Cafe, White/Pink/Brown Noise, Wind, Night) with mixing, presets, and Pomodoro ducking.
- **Module 16 (Advanced Custom Themes):** CSS-variable design tokens for **Cyber Dark**, **Light Paper**, **Synthwave**, **Warm Sepia**, and **Low-Power Monochrome**.
- **Module 17 (Multi-Profile Support):** Multiple isolated student profiles per account with server-side ownership checks and Parent summary integration.
- **Module 18 (Integration & Production QA):** Cross-module integration tests, security & performance audits, and deterministic 45-day demo seeding (`seed_demo_data`).

</details>

---

## 📁 Project Structure

```text
FocusMateAI/
├── backend/
│   ├── config/settings/       # Split settings: base.py, dev.py, test.py, prod.py
│   ├── accounts/              # Auth, JWT cookies, verification, multi-profile context
│   ├── studies/               # Sessions, events, tasks, subtasks, checklists, seed_demo_data
│   ├── analytics/             # Server aggregates, chronotypes, weekly reports, insights
│   ├── scheduling/            # Smart scheduler, Google/Outlook OAuth, .ics utilities
│   ├── gamification/          # XP ledger, levels, streaks, quests, 25 badges
│   ├── coach/                 # AI Coach adapters (Gemini/OpenAI/Groq) + safety pre-filter
│   ├── billing/               # SSLCommerz, bKash, Stripe, entitlements, invoices
│   ├── orgs/                  # B2B organizations, classrooms, K-Anonymity, 2FA, audit logs
│   └── core/                  # /api/health/, /api/ready/, /api/version/, middleware
├── frontend/
│   ├── public/                # Self-hosted MediaPipe WASM, models (.task/.tflite), SVG logo
│   ├── src/api/               # Fetch wrapper with silent 401 refresh & profile header
│   ├── src/components/        # CameraHUD, ControlBar, SubjectPicker, Charts, Tasks, Audio
│   ├── src/context/           # Auth, Profile, Theme, AmbientAudio, Sync contexts
│   ├── src/hooks/             # useAttentionEngine, usePhoneDetection, useGamification, etc.
│   ├── src/i18n/              # Complete English & Bengali localization
│   ├── src/pages/             # Landing, Live, Dashboard, Tasks, Schedule, Coach, Reports, Org
│   ├── src/workers/           # phoneWorker.js (EfficientDet-Lite0 cell phone + book)
│   ├── vercel.json            # Production CSP, caching, and SPA rewrites
│   └── vite.config.js         # Chunk splitting, VitePWA autoUpdate, bundle visualizer
├── extension/                 # Chrome/Edge Manifest V3 Companion Extension (zero-network)
├── scripts/                   # Bundle size, headers, backup/restore, loadtest scripts
├── render.yaml                # Render Blueprint for Django backend deployment
└── docs/                      # Deployment guides, user manual (BN), module docs (13–18), DPA
```

---

## 🚀 Local Quickstart

### 1. Backend (Django 5)
```bash
cd backend
python -m venv venv
# Windows: .\venv\Scripts\activate  |  Linux/Mac: source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py seed_demo_data
python manage.py runserver
```

### 2. Frontend (React 18 + Vite 5)
```bash
cd frontend
npm install
npm run dev
```

### 3. Companion Extension (Chrome / Edge)
1. Open `chrome://extensions` or `edge://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select `FocusMateAI/extension`.

---

## 🧪 Testing & Verification

| Check | Command | Verified Result |
| :--- | :--- | :--- |
| **Frontend & Extension Suite** | `npm --prefix frontend test` | **36 test files · 164/164 tests passed** |
| **Production Build (Vite + PWA)** | `npm --prefix frontend run build` | **Built cleanly** (`3,220` modules) |
| **Django Backend System Check** | `python backend/manage.py check` | **0 issues** |
| **Zero-Network Extension Scan** | `npx vitest run extension/test/zeroNetworkScan.test.js` | **0 network calls** (`connect-src 'none'`) |

---

## 📚 Documentation Index

- **Production Deployment (Render + Vercel):** [docs/DEPLOYMENT_RENDER_VERCEL.md](docs/DEPLOYMENT_RENDER_VERCEL.md)
- **Complete User Manual (Bengali):** [docs/USER_MANUAL_BN.md](docs/USER_MANUAL_BN.md)
- **Demo Data Seeding Guide:** [docs/DEMO_DATA_GUIDE.md](docs/DEMO_DATA_GUIDE.md)
- **Module Technical Docs:**
  - [Module 13 — Smart Task Planner](docs/modules/MODULE_13_SMART_TASK_PLANNER.md)
  - [Module 14 — Smart Scheduling & Calendar](docs/modules/MODULE_14_SMART_SCHEDULING_CALENDAR.md)
  - [Module 15 — Ambient Sounds Engine](docs/modules/MODULE_15_AMBIENT_SOUNDS.md)
  - [Module 16 — Advanced Custom Themes](docs/modules/MODULE_16_ADVANCED_CUSTOM_THEMES.md)
  - [Module 17 — Multi-Profile Support](docs/modules/MODULE_17_MULTI_PROFILE.md)
  - [Module 18 — Integration & Production QA](docs/modules/MODULE_18_INTEGRATION_QA.md)
- **Compliance & Operations:** [DPA](docs/legal/DPA.md) · [Runbook](docs/RUNBOOK.md) · [Launch Checklist](docs/LAUNCH_CHECKLIST.md)

---

## 📄 License
Licensed under the **MIT License**. Built with privacy-first principles for students.
