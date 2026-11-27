# Module 14 — Smart Scheduling & Calendar Integration

**Branch:** `module-14-smart-scheduling-calendar`  
**Base:** `module-13-smart-task-planner`  

---

## 1. Overview
Module 14 upgrades FocusMate AI's Weekly Study Plan into a personalized **Smart Scheduling** engine and integrates external calendars (**Google Calendar**, **Outlook / Microsoft Graph**, and **iCalendar `.ics` import/export**).

## 2. Smart Scheduling Engine (`backend/scheduling/scheduler.py`)
- Reads 30-day hourly focus metrics (`AnalyticsService.get_hourly`) and adaptive Pomodoro durations (`suggest_adaptive_pomodoro`) to determine the user's chronotype (`morning_lark`, `afternoon_peak`, `night_owl`) and peak focus hours.
- Schedules incomplete `StudyTask`s by priority and deadline while avoiding overlaps with preserved blocks and inserting breaks between sessions.
- Stores an explicit `ai_reason` explaining why each slot was recommended.
- Supports manual rescheduling (`manually_modified=True`), cancellation, and safe regeneration (never overwrites confirmed, synced, or manually modified blocks).

## 3. External Calendar OAuth 2.0 & Security
- **Providers:** `GoogleCalendarProvider` (`backend/scheduling/providers/google.py`) and `OutlookCalendarProvider` (`backend/scheduling/providers/outlook.py`).
- **Minimum Scopes:**
  - Google: `https://www.googleapis.com/auth/calendar.events`
  - Outlook: `Calendars.ReadWrite offline_access User.Read`
- **Token Security:**
  - OAuth CSRF `state` validated via `OAuthState` (15-min expiry, single use).
  - Access and refresh tokens are encrypted at rest with Fernet (`backend/scheduling/crypto.py`) and are **never** returned by API serializers or logged.
  - Supports automatic token refresh, revocation detection (`status='revoked'`), and disconnect/revoke controls.

### Required Environment Variables (Do Not Commit Secrets)
- `GOOGLE_CALENDAR_CLIENT_ID`
- `GOOGLE_CALENDAR_CLIENT_SECRET`
- `OUTLOOK_CALENDAR_CLIENT_ID`
- `OUTLOOK_CALENDAR_CLIENT_SECRET`

## 4. Synchronization & iCalendar (`.ics`)
- **Live Sync (`sync_connection_events`):** Prevents duplicate events via `external_event_id`, detects overlapping external events (`has_conflict`), detects remote deletions (`deleted_remotely`), and avoids silently overwriting blocks modified both locally and remotely.
- **iCalendar `.ics` (`ics_utils.py`):** Supports offline `.ics` export (`/api/v1/scheduling/export.ics`) and `.ics` import (`/api/v1/scheduling/import-ics/`), distinctly labeled as file import/export rather than live OAuth sync.

## 5. AI Coach Integration
- `WeeklyPlanCard.jsx` preserves existing functionality and adds **"Review & Sync to Calendar"**, importing proposed slots into `/app/schedule` for explicit user approval (unless `calendarAutoSync` is enabled).
