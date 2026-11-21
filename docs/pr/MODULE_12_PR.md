# Pull Request: Module 12 - B2B Organization & Classroom Dashboard with Privacy-First K-Anonymity

## Summary

This PR implements **Module 12: B2B Organization & Classroom Dashboard** for FocusMate AI, stacked on top of Module 11. It provides schools, coaching centers, university batches, and study organizations with robust classroom management, B2B student seat licenses, virtual synchronized study halls, and privacy-preserving cohort analytics.

## Key Changes

### 1. Education Privacy & K-Anonymity Engine
- **K-Anonymity Suppression:** Cohorts with fewer than 5 contributing students (`K_MIN_STUDENTS = 5`) automatically suppress distribution graphs and daily trends to prevent individual de-anonymization.
- **3-Tier Student Consent:** Students choose between `none` (zero sharing), `aggregate` (anonymous participation with pseudonyms), and `individual` (teacher weekly summary allowed).
- **Mandatory Staff 2FA & Audit Trail:** Teachers attempting to inspect an individual student's summary must have active 2FA (TOTP) verified within 4 hours. Every inspection creates an immutable `ViewAudit` entry with IP hash.
- **Zero Facial Data:** Adheres strictly to the platform invariant: no facial images or video ever leave the browser.

### 2. Backend Organization App (`backend/orgs/`)
- Models: `Organization`, `OrgMember`, `Classroom`, `ClassTeacher`, `Enrollment`, `StudyHall`, `Announcement`, `ViewAudit`, `SeatLicense`, `SeatAssignment`, `WeeklyCohortSnapshot`.
- Signal-driven integration with Module 11: assigning a student seat license automatically provisions `EntitlementGrant` (`source='org_seat'`).
- REST endpoints for organizations (`/api/v1/org/`) and classrooms (`/api/v1/classes/`).
- Automated management command (`generate_cohort_snapshots`).

### 3. Frontend Cockpit & Classroom UI (`frontend/src/`)
- Institution admin dashboard (`/org`) with seat license allocation and staff rosters.
- Classroom cockpit (`/org/classes/:classId`) with cohort analytics, student roster, live study hall monitor, and announcements.
- Student classroom portal (`/app/classes`) with join-by-code, live study hall synchronization, and consent configuration modal.
- Staff 2FA modal (`TwoFactorModal.jsx`) and cohort chart (`CohortAnalyticsChart.jsx`).
- Full bilingual i18n parity across Bengali and English (260 keys).

## Verification
- Vitest suite: 156/156 tests passing.
- i18n check: 260 keys in 100% parity across `en` and `bn`.
- Performance budgets: All chunks within limits (< 350 KB app chunks, < 120 KB CSS).
- Django test suite: All installed apps passing green.
- Migration check: Clean, no unapplied migrations.
