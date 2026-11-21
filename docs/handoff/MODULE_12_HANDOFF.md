# Module 12 Handoff Documentation: B2B Organization & Classroom Dashboard

## 1. Deliverables Summary

Module 12 delivers an enterprise-grade, privacy-first B2B Organization and Classroom Dashboard for FocusMate AI.

### Backend (`backend/orgs/`):
- **Models:** `Organization`, `OrgMember`, `OrgInvite`, `Classroom`, `ClassTeacher`, `Enrollment`, `Announcement`, `StudyHall`, `ViewAudit`, `SeatLicense`, `SeatAssignment`, `WeeklyCohortSnapshot`.
- **Privacy Rules & Logic (`rules.py`):**
  - K-Anonymity suppression (`K_MIN_STUDENTS = 5`).
  - 3-tier student consent enforcement (`none`, `aggregate`, `individual`).
  - Staff TOTP 2FA generation and 4-hour session validation (`pyotp`).
  - Automated `ViewAudit` logging on every individual summary inspection.
- **Signals (`signals.py`):** Seamless synchronization of `SeatAssignment` to Module 11 `EntitlementGrant` with `source='org_seat'`.
- **Management Commands:** `generate_cohort_snapshots.py` for automated weekly K-anonymized snapshots.
- **REST Endpoints:**
  - `/api/v1/org/`: Organization CRUD, member management, seat allocation, 2FA setup & verify, audit log inspection.
  - `/api/v1/classes/`: Classroom CRUD, join via code, roster view with pseudonym masking, student consent update, weekly cohort analytics, study hall heartbeats, announcements.

### Frontend (`frontend/src/`):
- **API Client:** `frontend/src/api/orgs.js`.
- **Privacy Helpers & Rules:** `frontend/src/lib/orgs/rules.js` and vitest tests in `frontend/src/lib/orgs/__tests__/rules.test.js`.
- **Components:**
  - `TwoFactorModal.jsx`: Interactive authenticator setup & 6-digit code verification.
  - `CohortAnalyticsChart.jsx`: K-Anonymity cohort visualization with automated suppression banner when K < 5.
  - `StudentConsentModal.jsx`: Transparent consent dialog allowing students to switch between None, Aggregate, and Individual tiers.
- **Pages:**
  - `/org`: `OrgDashboardPage.jsx`
  - `/org/:orgId/members`: `OrgMembersPage.jsx`
  - `/org/:orgId/seats`: `OrgSeatsPage.jsx`
  - `/org/classes/:classId`: `ClassroomDetailPage.jsx`
  - `/app/classes`: `ClassroomListPage.jsx`
  - `/app/classes/:classId`: `ClassroomStudentPage.jsx`
- **i18n:** 260 keys in 100% parity across English and Bengali.

---

## 2. Privacy & Safety Guarantees Verified

1. **K-Anonymity:** Cohort analytics with fewer than 5 active students censor detailed distribution graphs and display an explicit suppression notice.
2. **Student Autonomy:** Students who select `none` are completely omitted from analytics; students with `aggregate` only appear as random pseudonyms (`Student-XXXX`).
3. **Staff 2FA & Audit:** Viewing an individual student summary strictly requires active 2FA verification within 4 hours and logs a permanent entry in `ViewAudit`.
4. **Zero Biometrics:** No facial images, landmarks, or raw camera data ever leave the client browser.

---

## 3. Verification Status

- **Frontend Vitest Suite:** 156/156 tests passing.
- **i18n Key Parity:** 260 keys matching across `en` and `bn`.
- **Bundle Budgets:** All assets within budgets (< 350 KB for app chunks, < 120 KB for CSS).
- **Django Test Suite:** All 8 apps (`core`, `accounts`, `studies`, `analytics`, `gamification`, `coach`, `billing`, `orgs`) passing green.
