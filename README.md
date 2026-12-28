<div align="center">

<img src="frontend/public/logo.svg" alt="FocusMate AI Logo" width="88" height="88" />

# FocusMate AI

**Privacy-First, Real-Time AI Study & Productivity Companion (Modules 1–18)**

*"Your AI study mate that keeps you awake, organized, and deeply focused — without ever uploading your webcam."*

[![Live App](https://img.shields.io/badge/Live_Demo-Vercel-06b6d4?style=for-the-badge&logo=vercel&logoColor=white)](https://focus-mate-ai-liard.vercel.app)
[![Backend API](https://img.shields.io/badge/API-Render-46e3b7?style=for-the-badge&logo=render&logoColor=0f172a)](https://focusmate-backend-oty3.onrender.com/api/health/)
[![Frontend Tests](https://img.shields.io/badge/Frontend_Tests-164%2F164_Passing-10b981?style=for-the-badge&logo=vitest&logoColor=white)](#-testing--verification)
[![License](https://img.shields.io/badge/License-MIT-8b5cf6?style=for-the-badge)](LICENSE)

[![React](https://img.shields.io/badge/React-18-61dafb?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5-646cff?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-3-38bdf8?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Django](https://img.shields.io/badge/Django-5-092e20?style=flat-square&logo=django&logoColor=white)](https://www.djangoproject.com)
[![MediaPipe](https://img.shields.io/badge/MediaPipe-On--Device_WASM-00a8e8?style=flat-square)](https://developers.google.com/mediapipe)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169e1?style=flat-square&logo=postgresql&logoColor=white)](https://neon.tech)
[![Redis](https://img.shields.io/badge/Redis-Upstash-dc382d?style=flat-square&logo=redis&logoColor=white)](https://upstash.com)

[Live App](https://focus-mate-ai-liard.vercel.app) · [API Health](https://focusmate-backend-oty3.onrender.com/api/health/) · [Architecture](#%EF%B8%8F-system-architecture) · [Modules 1–18](#-complete-module-suite-modules-118) · [Quickstart](#-local-quickstart) · [Deployment](docs/DEPLOYMENT_RENDER_VERCEL.md)

</div>

---

## 🔒 Non-Negotiable Privacy Guarantees

- **100% On-Device Vision Engine:** Webcam frames and facial landmarks **never leave your browser RAM**. Face detection (`MediaPipe FaceLandmarker`) and object detection (`EfficientDet-Lite0`) run locally in WebAssembly & Web Workers.
- **Zero-Network Companion Extension:** The Chrome/Edge Manifest V3 extension runs under `connect-src 'none'` — guaranteed `0` outbound network requests. Only local eTLD+1 domain categories are computed.
- **Strict Server Privacy Boundary:** The Django REST API rejects any telemetry payload containing raw domain names or URLs (`400 Bad Request`).
- **Privacy-Gated AI Coach:** Student names, emails, and raw coordinates are stripped before contacting any LLM provider (`Gemini`, `OpenAI`, `Groq`).
- **B2B K-Anonymity ($K \ge 5$):** Organization and classroom analytics suppress cohorts smaller than 5 students and enforce 3-tier student consent + immutable audit logs.

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser (100% On-Device Vision & UI)"]
        CAM["Webcam Stream (Local RAM Only)"] --> MP["MediaPipe FaceLandmarker + EfficientDet Worker"]
        MP --> AE["AttentionEngine (EAR, PERCLOS, Gaze, Phone, Book)"]
        AE --> UI["React 18 + Cyber Dark / Custom Themes + Ambient Audio"]
        EXT["MV3 Extension (connect-src 'none')"] --> AE
        UI --> IDB["IndexedDB Offline Queue"]
    end

    subgraph Cloud["Production Cloud"]
        IDB -->|HTTPS + JWT / HttpOnly Cookie| API["Django 5 REST API (Render)"]
        API --> DB["Neon PostgreSQL"]
        API --> CACHE["Upstash Redis"]
        API --> OAUTH["Google / Outlook Calendar Sync"]
        API --> PAY["SSLCommerz / bKash / Stripe"]
        API --> LLM["AI Coach (Gemini / OpenAI / Groq)"]
    end
```

---

## ✨ Complete Module Suite (Modules 1–18)

<details open>
<summary><strong>👁️ Core Vision, Analytics & Coaching (Modules 1–10)</strong></summary>

| Module | Capability | Highlights |
| :--- | :--- | :--- |
| **1–2** | **Attention & Drowsiness Engine** | Real-time EAR, MAR yawn detection, iris gaze, 60s PERCLOS, 3s personal calibration, Reading Mode, and biometric HUD mesh. |
| **3** | **Session Sync & Offline PWA** | IndexedDB offline storage + auto-sync queue, guest mode, and HttpOnly JWT refresh rotation. |
| **4** | **Analytics Dashboard** | Exact Python ↔ JS parity, Weighted Focus Score, 24h chronotype windows, 7×24 heatmap, and SVG session timelines. |
| **5** | **Pomodoro & Gamification** | Auto focus/break splitting, XP & Levels (1–100), streaks with freezes, daily quests, 25 badges, and PNG share cards. |
| **6** | **Study Circles & Live Rooms** | Low-bandwidth study circles, WebSocket live rooms, and parent digest links. |
| **7** | **AI Coach, i18n & Desk Stand** | Safety-filtered AI debriefs, weekly plans, crisis helpline pre-filter, full **English ↔ বাংলা** bilingual UI, and Desk Stand mode. |
| **8** | **Production Hardening & Ops** | Split settings (`dev`/`test`/`prod`), `/api/health/` & `/api/ready/` probes, email verification, and strict CSP headers. |
| **9** | **On-Device Phone & Book Detection** | `EfficientDet-Lite0` Web Worker detects phone distractions and verifies real book presence for auto Reading Mode. |
| **10** | **Zero-Network Browser Extension** | Manifest V3 extension tracking active tab categories locally and correlating off-task browsing with gaze state. |

</details>

<details>
<summary><strong>🚀 Productivity Suite, Billing, B2B & Multi-Profile (Modules 11–18)</strong></summary>

| Module | Capability | Highlights |
| :--- | :--- | :--- |
| **11** | **Premium Passes & Checkout** | `SSLCommerz`, `bKash`, `Stripe`, and `MockGateway` adapters with zero card storage and `NEVER_PAYWALLED_FEATURES` invariants. |
| **12** | **B2B Org & Classrooms** | Institution portal (`/org/*`), classroom halls (`/app/classes/*`), K-Anonymity ($K \ge 5$), mandatory staff 2FA, and `ViewAudit` logs. |
| **13** | **Smart Task Planner** | Tasks, subtasks, persistent checklists, List & Kanban boards (`/app/tasks`), task-to-session linking, and deadline reminders. |
| **14** | **Smart Scheduling & Calendar** | Productivity DNA schedule generator (`/app/schedule`), Google & Outlook OAuth 2.0 (Fernet-encrypted tokens), conflict detection, and `.ics` import/export. |
| **15** | **Ambient Sounds Engine** | 11 procedural Web Audio API soundscapes (Rain, Forest, Ocean, Fireplace, Cafe, White/Pink/Brown Noise, etc.) with multi-track mixing & Pomodoro ducking. |
| **16** | **Advanced Custom Themes** | CSS-variable design tokens for **Cyber Dark**, **Light Paper**, **Synthwave**, **Warm Sepia**, and **Low-Power Monochrome**. |
| **17** | **Multi-Profile Support** | Multiple isolated student profiles under one account with server-enforced `X-FocusMate-Profile-Id` IDOR protection. |
| **18** | **Integration & Production QA** | End-to-end cross-module integration tests, security/performance audit, and demo data seeding (`seed_demo_data`). |

</details>

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 5, Tailwind CSS 3, Framer Motion, Recharts, Lucide Icons, VitePWA |
| **On-Device AI** | `@mediapipe/tasks-vision` (`FaceLandmarker` + `ObjectDetector` `efficientdet_lite0.tflite`), WebAssembly & Web Workers |
| **Backend** | Python 3.11+, Django 5, Django REST Framework, SimpleJWT, Gunicorn, WhiteNoise |
| **Database & Cache** | PostgreSQL (Neon), Redis (Upstash), IndexedDB (Client Offline) |
| **Integrations** | Google Calendar OAuth 2.0, Microsoft Graph / Outlook, `.ics`, SSLCommerz, Gemini / OpenAI / Groq |
| **Deployment** | Vercel (Frontend + PWA + CSP) & Render (Backend + Migrations) |

---

## 🚀 Local Quickstart

### 1. Backend (Django)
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

### 2. Frontend (Vite + React)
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

| Check | Command | Latest Verified Result |
| :--- | :--- | :--- |
| **Frontend & Extension Suite** | `npm --prefix frontend test` | **36 test files, 164/164 tests passed** |
| **Production Build (Vite + PWA)** | `npm --prefix frontend run build` | **Built cleanly** (`3,220` modules) |
| **Django Backend System Check** | `python backend/manage.py check` | **0 issues** |
| **Zero-Network Extension Scan** | `npx vitest run extension/test/zeroNetworkScan.test.js` | **0 network calls** (`connect-src 'none'`) |

---

## 📚 Documentation Index

- **Deployment (Render + Vercel):** [docs/DEPLOYMENT_RENDER_VERCEL.md](docs/DEPLOYMENT_RENDER_VERCEL.md)
- **User Manual (Bengali):** [docs/USER_MANUAL_BN.md](docs/USER_MANUAL_BN.md)
- **Demo Data Seeding Guide:** [docs/DEMO_DATA_GUIDE.md](docs/DEMO_DATA_GUIDE.md)
- **Module Guides (13–18):**
  - [Module 13 — Smart Task Planner](docs/modules/MODULE_13_SMART_TASK_PLANNER.md)
  - [Module 14 — Smart Scheduling & Calendar](docs/modules/MODULE_14_SMART_SCHEDULING_CALENDAR.md)
  - [Module 15 — Ambient Sounds Engine](docs/modules/MODULE_15_AMBIENT_SOUNDS.md)
  - [Module 16 — Advanced Custom Themes](docs/modules/MODULE_16_ADVANCED_CUSTOM_THEMES.md)
  - [Module 17 — Multi-Profile Support](docs/modules/MODULE_17_MULTI_PROFILE.md)
  - [Module 18 — Integration & QA](docs/modules/MODULE_18_INTEGRATION_QA.md)
- **Legal & Compliance:** [Data Processing Agreement (DPA)](docs/legal/DPA.md) · [Operations Runbook](docs/RUNBOOK.md) · [Launch Checklist](docs/LAUNCH_CHECKLIST.md)

---

## 📄 License
Licensed under the **MIT License**. Built with privacy-first principles for students.
