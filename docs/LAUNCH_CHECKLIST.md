# FocusMate AI - Production Launch Readiness Checklist

Use this checklist to verify production readiness prior to public release or beta traffic ramp-up.

---

## 1. Privacy & Data Protection Safeguards

- [x] **Zero Video Transmission:** Video stream, webcam frames, and MediaPipe facial mesh coordinates NEVER leave local browser RAM.
- [x] **LLM Privacy Gating:** All LLM coach prompts strip student real names, nicknames, email addresses, landmarks, and raw text questions.
- [x] **Zero Third-Party Trackers:** No runtime Google Analytics, Meta Pixel, Hotjar, or external CDN scripts embedded.
- [x] **No PII in Server Logs:** Logging middleware hashes client IP addresses (SHA-256 prefix) and masks authorization tokens and sensitive request bodies.
- [x] **COPPA / Child Privacy Safeguard:** Minimum age confirmation (13+) required at registration; under-13 usage requires parent-supervised guest mode.
- [x] **Draft Legal Verification:** `scripts/check_legal_placeholders.mjs` enforces verification of company details before production deploy.

---

## 2. Application Security & Access Control

- [x] **Content Security Policy (CSP):** Strict CSP configured in `frontend/vercel.json` disallowing `unsafe-inline` scripts and restricting `connect-src` to designated backend and self.
- [x] **HttpOnly Refresh Cookies:** Refresh tokens stored exclusively in `HttpOnly`, `SameSite=Lax`, and `Secure` cookies with path `/api/v1/auth/`.
- [x] **CSRF & Client Verification:** Refresh and logout endpoints validate request origin and enforce `X-FocusMate-Client: web` header.
- [x] **Brute-Force Lockout:** Login endpoint locks account temporarily after 5 consecutive failed attempts within 15 minutes.
- [x] **Rate Limiting:** Scoped throttling active across auth (`15/min`), verification requests (`3/hr`), and anonymous API routes.
- [x] **IDOR & Route Isolation:** Users cannot query or mutate study sessions, device sessions, or calibration profiles belonging to other users.
- [x] **Device Session Tracking:** Users can inspect active device sessions and revoke individual devices or all devices remotely.

---

## 3. Infrastructure & Performance

- [x] **Performance Budget Adherence:**
  - App main chunk: < 350 KB (Achieved: 340 KB).
  - Main CSS bundle: < 120 KB (Achieved: 86 KB).
  - Vendor chunks: React (177 KB), Motion (113 KB), MediaPipe (122 KB), Charts (406 KB).
- [x] **Offline Resilience & PWA:**
  - Service worker precaches application shell, MediaPipe wasm runtime, and `face_landmarker.task` model.
  - IndexedDB stores study sessions and sync queue for complete offline capability.
- [x] **Liveness & Readiness Probes:**
  - `/api/health/` liveness check returns 200 OK.
  - `/api/ready/` readiness check tests database query and Redis cache read/write.
- [x] **Database Maintenance:**
  - Connection pooling configured (`CONN_MAX_AGE=600`).
  - Automated daily backup script (`scripts/backup_db.sh`) and restore verification (`verify_restore`).

---

## 4. Testing & Quality Assurance

- [x] **Django Backend Unit Tests:** 78 / 78 passing (100% pass rate).
- [x] **Frontend Vitest Unit Tests:** 101 / 101 passing (100% pass rate).
- [x] **Playwright E2E Tests:** Auth flow, session cockpit, Axe accessibility audit, and PWA security assets covered.
- [x] **Mathematical Parity:** Server-side Python analytics and client-side JavaScript analytics verified identical.

---

## 5. Operations & Incident Readiness

- [x] **Remote Kill-Switch:** Singleton `AppConfig` enables immediate remote shutdown of coach, social circles, or full maintenance mode without redeploying code.
- [x] **Client Error Fingerprinting:** Frontend exceptions logged and deduplicated by SHA-256 fingerprint in `/api/v1/client-errors/`.
- [x] **Structured Logging:** JSON logs with `X-Request-ID` attached to all incoming and outgoing requests for distributed tracing.
- [x] **Rollback Plan:** Immediate rollback strategy documented in `docs/RUNBOOK.md` via Render and Vercel dashboards.
