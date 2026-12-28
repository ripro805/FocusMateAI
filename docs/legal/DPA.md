# FocusMate AI — Data Processing Agreement (DPA)

**Effective Date:** 2026-12-28  
**Version:** 1.0.0  
**Data Processor:** FocusMate AI (Operated by Md. Rifat Islam Rizvi), Dhaka, Bangladesh  
**Contact / DPO:** `rifatrizviofficial001@gmail.com`  
**Website:** `https://focusmate-ai.vercel.app`

---

## 1. Purpose & Roles (Controller vs. Processor)

This Data Processing Agreement ("DPA") governs the processing of student and staff personal data when an educational institution, school, coaching center, or organization ("**Data Controller**" or "**Institution**") uses the FocusMate AI B2B Classroom & Organization features (`Module 12`).

- **Data Controller:** The Institution determines the purposes and means of enrolling students/teachers into classrooms and reviewing aggregate class analytics.
- **Data Processor:** FocusMate AI processes study telemetry and account metadata strictly on documented instructions from the Institution and its authorized users.

---

## 2. Data Collection, Minimization & Retention Policy

### 2.1 Architectural Privacy Guarantees
- **Zero Video / Biometric Transmission:** All webcam attention, drowsiness, and optional phone detection runs 100% locally inside the user's browser via WebAssembly (MediaPipe / EfficientDet). Raw video frames and 468 facial landmarks never leave device RAM.
- **Zero Browsing URLs:** The optional Companion Browser Extension transmits only aggregate category seconds (`study`, `mixed`, `offtask`, `neutral`)—never domain names, URLs, or page titles.
- **K-Anonymity Classroom Protection ($K \ge 5$):** Organization and classroom cohort analytics enforce a minimum threshold of $K \ge 5$ active students before aggregated metrics are displayed, preventing single-student re-identification.

### 2.2 Retention Schedule
| Data Category | Storage Location | Retention Period |
| :--- | :--- | :--- |
| Webcam frames & facial landmarks | Browser RAM only | Dropped every ~30ms (never stored) |
| Study sessions, tasks & schedules | Neon PostgreSQL (encrypted TLS) | Until account/profile deletion or Institution offboarding |
| Cached AI Coach reports | Neon PostgreSQL | Purged after 90 days |
| Client error fingerprints (no PII) | Neon PostgreSQL | Purged automatically after 30 days |
| OAuth calendar tokens (if connected) | Neon PostgreSQL (Fernet encrypted) | Until user disconnects or deletes account |

---

## 3. Data Access Control & Security Measures

FocusMate AI enforces the following technical and organizational controls:
1. **Authentication & Session Security:** Argon2/PBKDF2 password hashing, HttpOnly rotating JWT refresh cookies, brute-force login lockout, and per-device session revocation.
2. **Authorization & IDOR Prevention:** Strict server-side ownership checks on all tasks, sessions, schedules, and `StudentProfile` (`X-FocusMate-Profile-ID`) requests.
3. **B2B Governance:** Role-based access control (`owner`, `admin`, `teacher`, `student`), staff TOTP 2FA support, and immutable `ViewAudit` logging for administrative views.
4. **Transport & Encryption:** HTTPS/TLS in transit; server-side Fernet encryption for external OAuth tokens.

---

## 4. User Data Rights (Deletion, Export & Consent)

- **Right to Export:** Any user may export their complete study history, tasks, and calibration baseline in JSON format at any time.
- **Right to Deletion:** Deleting an account or `StudentProfile` triggers immediate database CASCADE deletion across owned study records.
- **AI Coach Consent:** The AI Study Coach is disabled by default (`CoachConsent`) and requires explicit opt-in; prompts strip real names, emails, and biometric data.

---

## 5. Data Breach Notification Procedure

In the event of a confirmed personal data breach affecting Institution records:
1. **Containment:** Immediately revoke affected credentials/sessions and isolate impacted services.
2. **Notification:** Notify the Institution's designated contact within **72 hours** of confirmation, detailing the scope, affected data categories, and remediation steps.
3. **Audit & Remediation:** Preserve audit logs (`ViewAudit` / structured request logs) and provide a post-incident summary.

---

## 6. Sub-Processors

| Sub-Processor | Purpose |
| :--- | :--- |
| **Neon (PostgreSQL)** | Primary relational database storage |
| **Upstash (Redis)** | Rate limiting & ephemeral cache |
| **Vercel** | Frontend static/SPA hosting |
| **Render** | Backend Django API hosting |
| **SSLCommerz** | Optional Study Pass checkout processing |
| **Google / Microsoft** | Optional user-initiated Calendar OAuth sync |

---

## 7. Jurisdiction, GDPR & FERPA Alignment Notice

- **GDPR Alignment:** FocusMate AI implements data minimization, purpose limitation, explicit consent, JSON portability, and cascade erasure aligned with GDPR principles.
- **US FERPA Context:** When deployed by a U.S. educational institution subject to FERPA, the Institution acts as the Educational Agency/Institution retaining direct control over education records, and FocusMate AI operates as a "School Official" / service provider with legitimate educational interest under written institutional authorization.
- **Legal Review Requirement:** This document serves as FocusMate AI's standard DPA terms. Institutions subject to specific statutory frameworks (EU/UK GDPR, US FERPA, or local education laws) should have their legal counsel review and countersign this agreement prior to onboarding students.
