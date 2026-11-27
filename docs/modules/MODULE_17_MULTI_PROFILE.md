# Module 17 — Multi-Profile Support

**Branch:** `module-17-multi-profile`  
**Base:** `module-16-advanced-custom-themes`  

---

## 1. Overview
Module 17 extends FocusMate AI's student and parent accounts to support **multiple independent student profiles** under a single authorized account while preserving existing role-based auth, Parent View privacy rules, and B2B classroom protections.

## 2. Database & Isolation Architecture
- **`StudentProfile` (`backend/accounts/models.py`):** `id` (UUID), `owner` (FK to `User`), `display_name`, `avatar`, `is_default`, `daily_goal_minutes`, `timezone`, `language`, `settings` (validated JSON), `parent_can_view`.
- **`Profile.active_student_profile`:** Nullable FK tracking the currently active student profile on the server.
- **Data Isolation FKs:** Nullable `student_profile` FKs added to `studies.StudySession`, `studies.StudyTask`, and `scheduling.ScheduledBlock` (backward-compatible with all existing records).
- **Migrations:**
  - `backend/accounts/migrations/0004_studentprofile_profile_active_student_profile.py`
  - `backend/studies/migrations/0006_studysession_student_profile_and_more.py`
  - `backend/scheduling/migrations/0002_scheduledblock_student_profile.py`

## 3. Security & IDOR Prevention (`backend/accounts/profile_context.py`)
- `resolve_active_student_profile(request)` validates `X-FocusMate-Profile-Id` against `StudentProfile.objects.filter(id=..., owner=request.user)` on every request; unauthorized IDs are rejected with `403 Forbidden`.
- `scope_queryset_to_profile` strictly isolates non-default profiles (`student_profile=active_profile`) while keeping default profile backward-compatible with legacy records.
- Deleting the active profile safely resets `active_student_profile` to the default profile without logging the user out; the default profile cannot be deleted.
- Parent summary view (`GET /api/v1/profiles/<id>/summary/`) enforces `parent_can_view=True` for parent accounts.

## 4. Frontend Integration
- **`frontend/src/api/client.js`:** Attaches `X-FocusMate-Profile-Id` when an active profile is selected.
- **`ProfileContext.jsx` & `ProfileSwitcher.jsx`:** Header switcher to create, edit, delete, and switch profiles without signing out, plus `profileEpoch` route keying to clear stale UI state immediately on switch.
