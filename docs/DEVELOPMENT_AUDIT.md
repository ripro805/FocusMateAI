# FocusMate AI — Development Audit & Continuation Blueprint (Modules 13–18)

**Audit Date:** 2026-11-27  
**Baseline Branch:** `feature/module-12-org-dashboard`  
**Baseline Commit:** `53f45da23fe63180baf90313200e88da6832683c`  
**Scope:** Continuation from Module 12 through Module 18 while preserving all existing Modules 1–12 functionality.

---

## 1. Current Git State & Branch Conventions

### Branch Lineage
- `main` → `module-1` .. `module-10` (`4fd5773`) → `feature/module-11-premium-payments` (`76b4174`) → `feature/module-12-org-dashboard` (`53f45da`)
- Both `feature/module-11-premium-payments` and `feature/module-12-org-dashboard` are pushed and verified on `origin`.

### Uncommitted Changes Detected During Audit
Before creating `module-13-smart-task-planner`, the following uncommitted working tree changes were observed on `feature/module-12-org-dashboard`:
- Modified (formatting / trailing newlines):
  - `backend/billing/management/__init__.py`
  - `backend/billing/management/commands/__init__.py`
  - `backend/billing/migrations/__init__.py`
  - `backend/orgs/management/__init__.py`
  - `backend/orgs/management/commands/__init__.py`
  - `frontend/src/App.jsx` (whitespace/indentation formatting only)
- Untracked:
  - `docs/FEATURE_AUDIT_REPORT.md` (created in prior audit step)

> **Action:** Per preservation rules, these uncommitted changes are reported prior to any branch switch or code modification.

---

## 2. Existing Architecture & Module Structure

### Technology Stack
- **Frontend:** React 18, Vite 5, Tailwind CSS 3, Framer Motion, React Router DOM 7, Recharts 3, `@mediapipe/tasks-vision`, `vite-plugin-pwa`, Vitest, Playwright.
- **Backend:** Django 5+, Django REST Framework, `djangorestframework-simplejwt` (rotating refresh tokens + HttpOnly cookies), `drf-spectacular`, `pyotp`, `stripe`, SQLite (dev) / PostgreSQL (prod).
- **Browser Extension:** Manifest V3 (`extension/`) with zero-network CSP (`connect-src 'none'`).

### Existing Django Apps (`backend/`)
1. `core`: `AppConfig` (singleton remote config & kill switches), `ClientError`, `Feedback`, `DetectionReport`, health/config endpoints.
2. `accounts`: Custom `User` (email auth, email verification, age confirmation), `Profile` (language, plan, role `student`/`parent`, `daily_goal_minutes`, `settings` JSONField), `CalibrationProfile`, `DeviceSession`.
3. `studies`: `Subject`, `StudySession` (client_id idempotency, duration, state seconds, `focus_score`, `timeline`), `SessionEvent`, `TelemetryChunk`.
4. `analytics`: Daily/weekly aggregations, chronotype, 7x24 heatmap, 26-week calendar heatmap, deterministic rule-based insights.
5. `gamification`: XP, levels 1–50, daily streaks (freeze/repair), badges, daily quests, share cards.
6. `coach`: `CoachConsent`, `CoachReport`, `CoachUsage`, `MockProvider` / adapter, crisis pre-filter.
7. `billing`: `Plan`, `PlanConfig`, `EntitlementGrant`, `Payment`, `Receipt`, `Voucher`, `Coupon`, `Referral`, `Subscription`, `Refund`; `MockGateway`, `SSLCommerz`, `bKash`, `Stripe`.
8. `orgs`: `Organization`, `OrgMember` (TOTP 2FA), `Classroom`, `Enrollment` (consent tiers), `StudyHall`, `ViewAudit`, `SeatLicense`, `SeatAssignment`, `WeeklyCohortSnapshot`.

### Existing Frontend Layout (`frontend/src/`)
- Public routes: `/`, `/pricing`, `/privacy`, `/terms`, `/safety`, `/about`, `/contact`, `/credits`, `/refund-policy`, `/pricing-terms`.
- App Cockpit routes (`/app/*`): `/app` (`LivePage`), `/app/dashboard`, `/app/sessions/:id`, `/app/report`, `/app/achievements`, `/app/coach`, `/app/billing`, `/app/upgrade`, `/app/classes`, `/app/classes/:classId`.
- Org Cockpit routes (`/org/*`): `/org`, `/org/:orgId/members`, `/org/:orgId/seats`, `/org/classes/:classId`.
- Design System: Cyber Dark visual identity (`bg-slate-950`, `cyber-glass`, cyan/indigo gradients, `BackgroundFX.jsx`, `StatusOrb.jsx`).

---

## 3. Existing Feature Flags & Entitlements

### Remote Feature Flags (`backend/core/models.py` — `AppConfig`)
- `maintenance_mode`
- `phone_detection_enabled`
- `extension_enabled`
- `coach_enabled`
- `social_enabled`
- `signup_enabled`
- `payments_enabled`
- `premium_enabled`

### Subscription Entitlements (`backend/billing/constants.py`)
- `FEATURE_KEYS`:
  - `unlimited_history`
  - `higher_coach_quotas`
  - `extra_share_card_themes`
  - `higher_circle_limits`
  - `extended_weekly_report`
  - `cosmetic_themes` *(Reserved — partial hook ready for Module 16)*
- `NEVER_PAYWALLED_FEATURES`: Core detection, calibration, alerts, gentle mode, guest mode, offline sync, Pomodoro, basic gamification, 90-day dashboard, safety/privacy controls, data export, account deletion, crisis template.

---

## 4. Database Migration Conventions

- Standard Django `makemigrations` + `migrate` per app.
- Expand-only / backward-compatible migrations (nullable fields or explicit defaults for new columns).
- Verified via `python backend/manage.py makemigrations --check` (currently clean: `No changes detected`).

---

## 5. Baseline Verification Results

- **Frontend Unit Tests (`vitest run`):** 33 files, 156/156 tests passing.
- **i18n Parity (`node frontend/scripts/i18n-audit.mjs`):** 260 keys in 100% parity across `en.json` and `bn.json`.
- **Migrations Check:** Clean (`No changes detected`).
- **Backend Tests (`python backend/manage.py test ...`):** 112/112 tests passing across all 8 installed apps (`core`, `accounts`, `studies`, `analytics`, `gamification`, `coach`, `billing`, `orgs`).

---

## 6. Integration Points & Partial Implementations for Modules 13–18

| Module | Upcoming Scope | Existing Partial Hooks / Integration Points |
| :--- | :--- | :--- |
| **Module 13** | Smart Task Planner | `studies.Subject` & `studies.StudySession` (link tasks to sessions); `LivePage.jsx` active task selector; `DashboardPage.jsx` task completion metrics. |
| **Module 14** | Smart Scheduling & Calendar | `coach.CoachReport` (`WeeklyPlanCard.jsx` already generates 7-day schedules); extend with persisted schedule blocks, conflict checks, and `.ics` calendar export/import. |
| **Module 15** | Ambient Sounds | `frontend/src/lib/pomodoro/chime.js` and `alertManager.js` use Web Audio `AudioContext`; add non-blocking ambient soundscape engine + ducking on alerts + settings persistence in `Profile.settings`. |
| **Module 16** | Advanced Custom Themes | `billing.constants.FEATURE_KEYS['COSMETIC_THEMES']` (`cosmetic_themes`) already exists; wire CSS variable theme tokens + `Profile.settings` + theme picker UI. |
| **Module 17** | Multi-Profile Support | `accounts.User` + `Profile` (`role = student \| parent`); add sub-profile / learner profile switching scoped under an authenticated account with isolated study stats/settings. |
| **Module 18** | Integration & QA | Full end-to-end verification across Modules 1–17: Django tests, Vitest, bundle budget (`scripts/check_bundle_size.mjs`), i18n parity, security/privacy checks. |

---

## 7. Potential Regression Risks

1. **`Profile.settings` Allowlist (`backend/accounts/models.py`):** `validate_settings_json` rejects unknown keys (`ALLOWED_SETTINGS_KEYS`) and enforces an 8 KB payload cap. Any new client preferences (ambient sound, selected theme, active task) must be added to `ALLOWED_SETTINGS_KEYS` or stored in dedicated models.
2. **Frontend Bundle Size Budget (`scripts/check_bundle_size.mjs`):** Main app chunk (`index-*.js`) is currently ~316 KB against a strict **350 KB** ceiling, and CSS is ~98 KB against **120 KB**. New pages must be `React.lazy()` loaded and heavy assets/audio generators kept lightweight or split cleanly.
3. **i18n Parity (`scripts/i18n-audit.mjs`):** All new UI strings using `t(...)` must keep `en.json` and `bn.json` in exact key parity.
4. **AudioContext Contention:** Module 15 ambient audio must not break `alertManager.js` Level 1–3 drowsiness/distraction alerts or `chime.js` Pomodoro chimes.
5. **Never-Paywalled Core Invariant:** Modules 13–17 must never gate core focus detection, alerts, Pomodoro, or safety controls behind paid entitlements.

---

## 8. Proposed Implementation Sequence

1. **`module-13-smart-task-planner`** (from `feature/module-12-org-dashboard` after resolving/confirming uncommitted state)
2. **`module-14-smart-scheduling-calendar`** (from `module-13-smart-task-planner`)
3. **`module-15-ambient-sounds`** (from `module-14-smart-scheduling-calendar`)
4. **`module-16-advanced-custom-themes`** (from `module-15-ambient-sounds`)
5. **`module-17-multi-profile`** (from `module-16-advanced-custom-themes`)
6. **`module-18-integration-qa`** (from `module-17-multi-profile`)
