# Module 13 — Smart Task Planner

**Branch:** `module-13-smart-task-planner`  
**Base:** `feature/module-12-org-dashboard` (`53f45da`)  

---

## 1. Overview
Module 13 upgrades FocusMate AI's existing `Subject` and `WeeklyPlanCard` capabilities into a complete, interactive **Smart Task Planner** integrated directly with Focus Sessions and the AI Coach.

## 2. Database & Backend Architecture

### New Models (`backend/studies/models.py`)
- **`StudyTask`**: `id` (UUID), `user`, `subject` (nullable FK to `Subject`), `title`, `description`, `priority` (`low | medium | high | urgent`), `category` (`study | assignment | exam_prep | reading | project | revision | other`), `status` (`todo | in_progress | completed`), `due_date`, `deadline`, `estimated_minutes`, `actual_focused_seconds`, `completed_at`, `created_at`, `updated_at`.
- **`Subtask`**: `id` (UUID), `task` (FK), `title`, `is_completed`, `order`.
- **`TaskChecklistItem`**: `id` (UUID), `task` (FK), `text`, `is_completed`, `order`.
- **`StudySession.task`**: Expand-only nullable FK (`on_delete=SET_NULL`) linking completed focus sessions to a `StudyTask`. Deleting a task never deletes historical study sessions.
- **`Profile.settings` (`ALLOWED_SETTINGS_KEYS`)**: Added `taskRemindersEnabled` and `taskReminderHoursBefore`.

### Migration
- `backend/studies/migrations/0005_studytask_studysession_task_subtask_and_more.py`

### REST Endpoints
- `GET / POST /api/v1/tasks/` — List (supports `subject`, `priority`, `status`, `category`, `due_date`, `bucket` [`today`, `upcoming`, `overdue`, `completed`, `high_priority`], `search`, `sort` [`priority`, `deadline`, `created_at`]) + Dashboard stats; Create task.
- `GET / PATCH / DELETE /api/v1/tasks/<uuid:pk>/` — Retrieve, update, or safely delete task.
- `POST /api/v1/tasks/<uuid:task_id>/subtasks/` & `PATCH / DELETE .../subtasks/<uuid:subtask_id>/`
- `POST /api/v1/tasks/<uuid:task_id>/checklist/` & `PATCH / DELETE .../checklist/<uuid:item_id>/`
- `GET /api/v1/tasks/reminders/` — Upcoming deadline, overdue, and 24h completion notifications respecting user settings.
- `GET /api/v1/coach/task-recommendations/` — Analyzes incomplete/upcoming tasks, scores urgency, suggests adaptive Pomodoro durations, and matches against the latest `WeeklyPlan` without fabricating progress.

## 3. Frontend Architecture
- **API Client:** `frontend/src/api/tasks.js`
- **Pure Helpers & Unit Tests:** `frontend/src/lib/tasks/taskUtils.js`, `frontend/src/lib/tasks/__tests__/taskUtils.test.js`
- **Components:** `TaskFormModal.jsx`, `TaskDetailDrawer.jsx`, `TaskRemindersBanner.jsx`
- **Page:** `frontend/src/pages/TasksPage.jsx` mounted at `/app/tasks` with List & Kanban views, filters, search, sorting, AI Task Advisor panel, and direct **Start Focus Session** launch.
- **Session Integration:** `payloadBuilder.js` & `App.jsx` automatically attach the active task ID and subject when saving a completed focus session.
