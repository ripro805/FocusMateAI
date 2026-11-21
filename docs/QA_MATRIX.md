# FocusMate AI - Quality Assurance & Compatibility Matrix

This document defines the browser, operating system, device hardware, and automated test coverage standards for FocusMate AI.

---

## 1. Browser & Platform Compatibility Matrix

| Platform / OS | Browser | Tier | Status | Verification Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Windows 10 / 11** | Google Chrome (Latest) | Tier 1 | ✅ Fully Supported | Full hardware acceleration, WebAssembly SIMD enabled. |
| **Windows 10 / 11** | Microsoft Edge (Chromium) | Tier 1 | ✅ Fully Supported | Identical engine to Chrome. Fast landmark tracking. |
| **Windows 10 / 11** | Mozilla Firefox (Latest) | Tier 1 | ✅ Fully Supported | WebAssembly SIMD verified; camera permissions prompt verified. |
| **macOS (Sonoma / Ventura)** | Safari (16+) | Tier 1 | ✅ Fully Supported | WebKit MediaStream constraints supported; PWA installable. |
| **macOS (Sonoma / Ventura)** | Google Chrome (Latest) | Tier 1 | ✅ Fully Supported | Native M1/M2/M3 Apple Silicon hardware acceleration. |
| **Linux (Ubuntu 22.04 LTS)** | Chrome / Chromium | Tier 1 | ✅ Fully Supported | Tested under headless CI and standard desktop Wayland/X11. |
| **Android 12+** | Google Chrome Mobile | Tier 1 | ✅ Fully Supported | Desk Stand mode optimized (landscape & low-power 15 FPS throttle). |
| **Android 12+** | Samsung Internet | Tier 2 | ✅ Supported | Tested with standalone PWA manifest installation. |
| **iOS / iPadOS 16.4+** | Mobile Safari | Tier 1 | ✅ Fully Supported | Standalone PWA install supported; camera auto-suspends on background. |
| **Legacy / Incompatible** | IE 11 / Opera Mini / UC Browser | Unsupported | ❌ Blocked | Blocked with graceful unsupported browser warning banner. |

---

## 2. Hardware & Environmental Test Scenarios

| Test Scenario | Test Condition | Target Behavior | Result |
| :--- | :--- | :--- | :--- |
| **Low Ambient Light** | < 100 lux (evening study) | Baseline EAR adapts; warning chip prompts user to improve lighting if confidence drops. | Pass ✅ |
| **Spectacles / Glasses** | Thick frames & anti-glare reflection | Eye landmark coordinates tracked via iris anchor; EAR remains stable after calibration. | Pass ✅ |
| **Head Tilt / Book Reading** | Pitch -25° to -35° looking down | Reading/Writing mode dampens false drowsy alarms; requires consecutive PERCLOS drop. | Pass ✅ |
| **Low-End Hardware / Throttled CPU** | 4x CPU slowdown (simulated phone) | Attention Engine throttles to 15 FPS to conserve battery while maintaining accuracy. | Pass ✅ |
| **Camera Interruption / Permission Revoke** | User disables camera mid-session | Session pauses cleanly, shows user-friendly banner, does not crash session recorder. | Pass ✅ |
| **Network Disconnect Mid-Session** | Airplane mode during study | IndexedDB stores full session timeline locally; SyncQueue auto-syncs when online. | Pass ✅ |

---

## 3. Automated Test Coverage Overview

FocusMate AI maintains a multi-layered automated test suite spanning unit, integration, and end-to-end specifications:

### Backend Test Suite (Django / DRF)
- **Total Tests:** 86
- **Pass Rate:** 100%
- **Coverage Areas:**
  - `accounts`: User authentication, HttpOnly refresh cookies, CSRF validation, email verification token signing & verification, password reset enumeration-resistance, brute-force lockout, device session management, IDOR isolation.
  - `analytics`: Daily/weekly focus aggregation, streak calculation, hourly distribution, session timeline segmentation, web distraction analytics (`/api/v1/analytics/web/`), 6 deterministic web insights.
  - `gamification`: XP rewards, level curves, badge unlocks, daily quest progression, `CLEAN_BROWSER_SESSION` quest, `CLEAN_BROWSER` and `TAB_TAMER` badges.
  - `coach`: AI debrief generation, crisis keyword pre-filtering, LLM fallback to rule-based debriefs, email verification gating, web allowlist context filtering.
  - `studies`: StudySession and SessionEvent creation, bulk ingest, validation filters, web accounting duration caps and strict domain privacy rejection (400 on domain payloads).
  - `core`: Liveness (`/api/health/`), readiness (`/api/ready/`), version info, remote configuration (`extension_enabled`, `min_extension_version`), client error deduplication, detection feedback telemetry, RBAC on ops statistics.

### Frontend & Extension Test Suite (Vitest)
- **Total Tests:** 149
- **Pass Rate:** 100%
- **Coverage Areas:**
  - `attentionEngine`: EAR/MAR computation, PERCLOS sliding-window metrics, iris gaze tracking, reading mode suppression, FPS independence, web distraction priority.
  - `calibration`: Baseline normalization, neutral pitch/yaw calculation, threshold derivation.
  - `alertManager`: Alert levels (1-3), escalation cooldowns, gentle mode audio suppression.
  - `pomodoro`: Focus/break phase transitions, auto-session slicing, notification triggers.
  - `analytics parity`: 100% mathematical parity between server-side Python aggregates and IndexedDB client-side JavaScript aggregates (including `computeWebAnalytics`).
  - `gamification parity`: Identical level curves and badge achievements for guest mode and authenticated users.
  - `syncQueue`: Offline queueing, exponential backoff, retry logic.
  - `i18n`: Comprehensive Bengali/English string matching and locale switching (163 keys).
  - `extension/domain`: eTLD+1 extraction, multi-part ccTLD handling (`.com.bd`, `.edu.bd`, `.co.uk`, etc.), internal browser URL filtering.
  - `extension/accounting`: Gap clamping, interval slicing, allowed mode transitions, idle purge (30-day retention).
  - `extension/nudges`: Badging, desktop notifications, interstitial pause cooldowns.
  - `extension/zero-network`: Static scan verifying 0 external network calls and `connect-src 'none'` CSP compliance.

### End-to-End Suite (Playwright)
- **Browser:** Chromium (Desktop & Mobile emulation)
- **Specifications:**
  - `e2e/auth-flow.spec.js`: Landing page navigation, registration dialog, age consent checkbox, cockpit routing.
  - `e2e/session-flow.spec.js`: Camera initialization, live metric overlays, cockpit tabs, quick actions.
  - `e2e/accessibility.spec.js`: Automated Axe-core audit verifying WCAG 2.1 Level AA compliance (color contrast, ARIA labels, focus traps).
  - `e2e/pwa-security.spec.js`: PWA manifest, service worker registration, robots.txt route protection, sitemap validity.
