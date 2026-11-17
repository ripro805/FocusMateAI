# FocusMate AI 🧠⚡ (Module 5)

> **"Your AI study mate that keeps you awake and focused."**

FocusMate AI is a futuristic real-time attention, drowsiness, and fatigue detection web application designed specifically for students. It monitors focus, posture, and alertness during study sessions, provides smart, non-annoying cognitive feedback, seamlessly integrates with a Pomodoro timer, saves study history securely, delivers deep visual study analytics, and rewards consistent effort through a healthy, non-punitive gamification layer.

---

## 🔒 Core Privacy Guarantee
**Video, camera frames, and facial landmarks NEVER leave your browser.**  
All facial landmark detection, iris gaze tracking, eye aspect ratio (EAR), and head pose estimation execute **100% client-side** using `@mediapipe/tasks-vision` (WebAssembly & WebGL GPU acceleration). The backend REST API server receives only high-level aggregated study statistics (seconds spent in each state, blink/yawn counts, and discrete events). During Pomodoro breaks, video tracks are immediately stopped and hardware is completely released.

---

## ✨ What's New in Module 5

1. **Smart Pomodoro System Integrated with Vision AI**:
   - Every Pomodoro focus block is an independent `StudySession` linked by `pomodoro_run_id`, maintaining analytics integrity.
   - Breaks are **not** sessions and are never counted as study time.
   - Automatic camera release on break (hardware video tracks stopped for guaranteed rest & privacy).
   - Drift-free timestamp-based engine (`phaseStartAt` / `phaseEndAt`), tab title countdown, and Screen Wake Lock API.
   - Procedural Web Audio chimes for break start and focus start (zero external audio files).
   - Smart break suggestion when fatigue level $\ge 3$ or multiple Level 3 alerts occur.
   - Calming break screen featuring an 8-second breathing orb and 5 rotating eye & posture exercises (20-20-20 rule, slow blinking, figure-8 rolling, neck release, hydration).

2. **Healthy, Non-Punitive Gamification Layer**:
   - **XP Math & Formulas**: Base XP ($2 \times \text{min}$), quality multipliers ($1.4\times$ for $\ge 90\%$, $1.2\times$ for $\ge 75\%$), Pomodoro completion bonus ($+15$ XP), calibration bonus ($+5$ XP), long focus bonus ($+10$ XP).
   - **Wellbeing Guardrail**: Strict daily cap of 1,000 session XP, zero XP/badges for late-night studying (12 AM - 5 AM), and a supportive Rest Nudge banner after 6 hours of studying or when the cap is reached.
   - **Level Progression (1-100)**: Square-root formula ($L = 1 + \lfloor\sqrt{\text{XP}/40}\rfloor$) with bilingual ranks (Novice to Legend).
   - **Streak Simulation & Freezes**: Qualifying days ($\ge 25$ min in user timezone), automatic streak freezes (max 2) earned every 7 qualifying days. No guilt or shame copy.
   - **Deterministic Daily Quests**: 3 daily quests generated via `md5(user_id:date)` with 100% hash parity between Python and pure JS.
   - **25 Achievement Badges**: Bronze, Silver, Gold, Diamond, and Secret badges with progress rings and tier badges.
   - **High-Resolution Canvas Share Cards**: 1080×1080 (Square) and 1080×1920 (Story) PNG cards generated entirely in-browser with Web Share API and download fallback. Zero biometric data.

3. **100% Client-Server Parity Guarantee**:
   - Authenticated users get server-authoritative numbers from `/api/v1/gamification/`.
   - Guest users compute **identical** numbers purely on-device from IndexedDB via pure functions in `lib/gamification/`.
   - Verified with shared parity fixtures across both Django (`python backend/manage.py test gamification`) and Vitest (`npm run test`).

1. **Full-Featured Study Analytics Dashboard**:
   - Executive KPI cards (Study Time, Weighted Focus Score, Longest Streak, Microsleeps & Yawns).
   - Radial Goal Ring showing today's progress toward the daily target.
   - Dual-axis Daily Trends chart (study minutes bars + focus score line via Recharts).
   - Attention State Donut chart (Focused, Reading, Distracted, Drowsy, Away).
   - 24-Hour Chronotype Focus Window chart (best hours highlighted, dips noted).
   - 7×24 Weekday-Hour Heatmap matrix (168 hourly cells).
   - 26-Week (182 days) GitHub-style study activity calendar with 5-level quantiles and goal-hit indicators.
   - Session Duration Sweet Spot chart (<15m, 15-30m, 30-60m, 60-90m, >90m).
   - Subject Performance Comparison bars.
   - Searchable, sortable study session table with direct deep dive links.

2. **100% Client-Server Analytics Parity**:
   - Authenticated students fetch server-aggregated data from 11 user-isolated REST endpoints (`/api/v1/analytics/`).
   - Guest students compute **identical** analytics purely in-browser from IndexedDB via `lib/analytics/index.js`.
   - Verified with parity tests on shared multi-day fixtures (`analytics_parity_fixture.json`).

3. **Strict Weighted Focus Score Authority**:
   $$\text{Weighted Focus Score} = \left( \frac{\sum \text{focused\_time}}{\sum \text{study\_seconds}} \right) \times 100$$
   - Focus scores for any period are **NEVER** computed by averaging per-session scores (which distorts true cognitive performance).

4. **10-Second Timeline Buckets & Local Midnight Splitting**:
   - Encoded `FRDZA` characters representing 10-second intervals (`started_at + i * 10s`).
   - Buckets are distributed into local user timezone hours (`Profile.timezone`, default `Asia/Dhaka`).
   - Sessions crossing midnight correctly distribute buckets to the respective calendar days and hours.

5. **Deterministic Rule-Based Insights Engine**:
   - Transparent, mathematical algorithms with zero external LLM dependencies.
   - Rules: `BEST_FOCUS_WINDOW`, `LOW_ENERGY_WINDOW`, `SUBJECT_FOCUS_GAP`, `SWEET_SPOT_LENGTH`, `LONG_SESSION_FATIGUE`, `IMPROVING`/`DECLINING`, `CONSISTENCY_HIGH`/`LOW`, `GOAL_HIT_HIGH`/`LOW`, `MICROSLEEP_WARNING`, `YAWN_SPIKE`, `BREAK_PATTERN`.
   - Priority sorting with confidence scores and top 5 cap.
   - Bilingual (Bengali & English) templates in `i18n/insights.js`.

6. **Single-Session Deep Dive & Timeline Strip**:
   - Interactive horizontal SVG timeline strip decoding runs of `F`, `R`, `D`, `Z`, `A`.
   - Discrete event markers (yawns, microsleeps, alerts, tab visibility).
   - Auto-detected analytical moments (Longest Focus Streak, First Drowsy Moment, Distraction Run).
   - In-place study notes editor and session deletion.

7. **Weekly Executive Report with Print Stylesheets**:
   - ISO week selector (`?week=YYYY-Www`) with previous/next week navigation.
   - Delta comparisons vs previous week ($\Delta$ time, $\Delta$ score).
   - 7-day goal indicators, best & worst day, best focus window, top subject.
   - Clean `@media print` layout: white background, black high-contrast typography, hidden navigation buttons, perfect for PDF export.

8. **Optimized Code-Splitting Architecture**:
   - `DashboardPage`, `SessionDetailPage`, and `WeeklyReportPage` are lazy-loaded with `React.lazy` and `Suspense`.
   - The live study cockpit remains ultra-fast and lightweight with zero Recharts overhead in the initial bundle.
   - Desktop navigation bar and responsive mobile bottom tab bar (390px viewport optimized).

9. **60-Day Seeded Demo Dataset**:
   - `python backend/manage.py seed_demo` seeds 86 sessions across 60 days with realistic patterns for `demo@focusmate.local` (8-11am peak, 3-6pm low energy, Math weak, 25-45m sweet spot).

---

## 🏗️ Architecture & Folder Structure

```
FocusMateAI/ (Root Workspace)
├── backend/
│   ├── manage.py
│   ├── config/            # Django settings (JWT, CORS, OpenAPI, Throttling), urls
│   ├── accounts/          # Custom User, Profile, CalibrationProfile, SimpleJWT auth
│   ├── studies/           # Subject, StudySession, SessionEvent, Bulk 207 sync, 60-day seed_demo
│   ├── analytics/         # Module 4 Analytics (views, services, insights, utils, tests)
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
│       ├── App.jsx        # Router setup, desktop navbar, mobile bottom tabs, lazy pages
│       ├── api/
│       │   ├── client.js      # In-memory access token, fetch wrapper
│       │   ├── auth.js        # Auth & profile endpoints
│       │   ├── subjects.js    # Academic subject CRUD
│       │   ├── sessions.js    # Study session CRUD & bulk sync
│       │   └── analytics.js   # 11 Analytics REST endpoints
│       ├── pages/
│       │   ├── LivePage.jsx           # Live webcam cockpit with 100% on-device vision
│       │   ├── DashboardPage.jsx      # Master visual analytics dashboard
│       │   ├── SessionDetailPage.jsx  # Single session deep dive with timeline strip
│       │   └── WeeklyReportPage.jsx   # Weekly executive report with PDF print styles
│       ├── components/
│       │   ├── dashboard/             # 16 Specialized dashboard visualization components
│       │   │   ├── useAnalytics.js
│       │   │   ├── ChartCard.jsx
│       │   │   ├── KpiCard.jsx
│       │   │   ├── GoalRing.jsx
│       │   │   ├── DailyTrendChart.jsx
│       │   │   ├── StateDonut.jsx
│       │   │   ├── BestHoursChart.jsx
│       │   │   ├── WeekdayHourHeatmap.jsx
│       │   │   ├── CalendarHeatmap.jsx
│       │   │   ├── SubjectCompare.jsx
│       │   │   ├── DurationSweetSpot.jsx
│       │   │   ├── InsightCards.jsx
│       │   │   ├── SessionTimelineStrip.jsx
│       │   │   ├── SessionTable.jsx
│       │   │   ├── RangeSelector.jsx
│       │   │   └── EmptyState.jsx
│       │   ├── CameraHUD.jsx
│       │   ├── StatusOrb.jsx
│       │   ├── MetricCard.jsx
│       │   ├── ControlBar.jsx
│       │   ├── CalibrationWizard.jsx
│       │   ├── AlertOverlay.jsx
│       │   ├── SettingsPanel.jsx
│       │   ├── DebugPanel.jsx
│       │   ├── pomodoro/              # PomodoroPanel, BreakScreen, Eye exercises
│       │   └── gamification/          # XPBar, Badges, Quests, Confetti, ShareDialog
│       ├── lib/
│       │   ├── analytics/             # Pure on-device analytics engine (client-server parity)
│       │   ├── gamification/          # Pure XP, levels, streak, quest, badge engine
│       │   ├── pomodoro/              # Drift-free timestamp Pomodoro engine & chimes
│       │   ├── shareCard.js           # Pure HTML5 canvas 1080p card generator
│       │   ├── wakeLock.js            # Screen Wake Lock API wrapper
│       │   ├── titleTimer.js          # Tab title countdown & emoji manager
│       │   ├── idb.js                 # Native promise IndexedDB store
│       │   ├── sessionRecorder.js     # Pure session telemetry tracker
│       │   └── ...
│       ├── pages/
│       │   ├── LivePage.jsx
│       │   ├── DashboardPage.jsx
│       │   ├── AchievementsPage.jsx   # Level hero, streak calendar, quests, badges, XP ledger
│       │   ├── SessionDetailPage.jsx
│       │   └── WeeklyReportPage.jsx
│       └── i18n/
│           ├── insights.js            # Bilingual insight & highlight templates
│           └── gamification.js        # Bilingual badges, quests, levels, eye exercises
├── docs/
│   ├── MODULE_1_BANGLA.md
│   ├── MODULE_2_BANGLA.md
│   ├── MODULE_3_BANGLA.md
│   ├── MODULE_4_BANGLA.md
│   └── MODULE_5_BANGLA.md
└── shared_fixtures/
    ├── analytics_parity_fixture.json    # Reference dataset verifying analytics parity
    └── gamification_parity_fixture.json # Reference dataset verifying gamification parity
```

---

## 🚀 Quickstart & Verification

### 1. Backend Setup & Demo Seeding
```bash
# Activate virtualenv (if not active)
python -m venv backend/venv
backend\venv\Scripts\activate   # Windows

# Install backend dependencies
pip install -r backend/requirements.txt

# Run migrations
python backend/manage.py migrate

# Seed 45-day demo dataset with Pomodoro runs, 12-day streak & badges
python backend/manage.py seed_demo

# Run backend test suite (45 tests passing 100%)
python backend/manage.py test accounts studies analytics gamification core

# Start Django development server (Port 8000)
python backend/manage.py runserver 0.0.0.0:8000
```

### 2. Frontend Setup & Verification
```bash
cd frontend

# Install dependencies
npm install

# Run frontend test suite (88 tests passing 100%)
npm run test

# Verify production build & code-splitting
npm run build

# Start Vite development server (Port 5173)
npm run dev
```

### 3. Demo Credentials
- **Email:** `demo@focusmate.local`
- **Password:** `DemoPass123!`
- **Timezone:** `Asia/Dhaka`
- **Goal:** 120 minutes/day

---

## 🧪 Parity Verification Highlights

In `shared_fixtures/analytics_parity_fixture.json`:
- **Total Study Seconds:** $14,400\text{s}$ (4.0 hours)
- **Focused Seconds:** $10,140\text{s}$ ($7,200\text{s}$ focused + $2,940\text{s}$ reading)
- **Weighted Focus Score:** $\frac{10140}{14400} \times 100 = \mathbf{70.4\%}$
- **Naive Average Score:** $\frac{83.3 + 88.9 + 55.6 + 91.7 + 50.0 + 88.9}{6} = \mathbf{76.4\%}$
- Both Django backend and React frontend produce **exactly 70.4%**.
- Midnight session split (Session 5): distributes 600s to 2026-05-12 (hour 23) and 1800s to 2026-05-13 (hour 0). Both Django and Frontend match identically.

---

## 📜 Documentation & Deep Dives
Detailed Bengali documentation is available in `docs/`:
- [Module 1 (Live Vision AI)](file:///docs/MODULE_1_BANGLA.md)
- [Module 2 (Calibration & Smart Alerts)](file:///docs/MODULE_2_BANGLA.md)
- [Module 3 (Accounts, Sessions & Sync)](file:///docs/MODULE_3_BANGLA.md)
- [Module 4 (Analytics, Heatmaps & Insights)](file:///docs/MODULE_4_BANGLA.md)
