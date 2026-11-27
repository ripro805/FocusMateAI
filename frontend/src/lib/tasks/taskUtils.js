/**
 * FocusMate AI - Module 13 Task Planner Pure Helpers
 */

export const TASK_PRIORITIES = ['low', 'medium', 'high', 'urgent'];
export const TASK_STATUSES = ['todo', 'in_progress', 'completed'];
export const TASK_CATEGORIES = ['study', 'assignment', 'exam_prep', 'reading', 'project', 'revision', 'other'];

export const ACTIVE_TASK_STORAGE_KEY = 'focusmate_active_task';

export function computeItemsProgress(items = []) {
  if (!Array.isArray(items) || items.length === 0) {
    return { total: 0, completed: 0, percentage: 0 };
  }
  const completed = items.filter((item) => Boolean(item?.is_completed)).length;
  const percentage = Math.min(100, Math.max(0, Math.round((completed / items.length) * 100)));
  return { total: items.length, completed, percentage };
}

export function computeTimeProgress(actualFocusedSeconds = 0, estimatedMinutes = 0) {
  const estSeconds = Math.max(0, Number(estimatedMinutes) || 0) * 60;
  if (estSeconds <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round(((Number(actualFocusedSeconds) || 0) / estSeconds) * 100)));
}

export function getActiveTaskFromStorage() {
  try {
    const raw = localStorage.getItem(ACTIVE_TASK_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setActiveTaskInStorage(task) {
  try {
    if (!task) {
      localStorage.removeItem(ACTIVE_TASK_STORAGE_KEY);
      return;
    }
    localStorage.setItem(
      ACTIVE_TASK_STORAGE_KEY,
      JSON.stringify({
        id: task.id,
        title: task.title,
        subject: task.subject || null,
        subject_name: task.subject_name || null,
        estimated_minutes: task.estimated_minutes || 30,
      })
    );
  } catch {
    // ignore storage quota errors
  }
}
