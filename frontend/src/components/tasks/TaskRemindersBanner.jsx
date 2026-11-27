import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

export default function TaskRemindersBanner({ reminders, onRefresh }) {
  const { user, updateUserProfile } = useAuth();
  const [showConfig, setShowConfig] = useState(false);

  const currentSettings = user?.profile?.settings || {};
  const [enabled, setEnabled] = useState(currentSettings.taskRemindersEnabled ?? true);
  const [hoursBefore, setHoursBefore] = useState(currentSettings.taskReminderHoursBefore ?? 24);
  const [saving, setSaving] = useState(false);

  if (!reminders) return null;

  const overdueCount = reminders.overdue_tasks?.length || 0;
  const upcomingCount = reminders.upcoming_deadlines?.length || 0;
  const completedCount = reminders.recently_completed?.length || 0;

  async function handleSaveConfig(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await updateUserProfile({
        settings: {
          ...currentSettings,
          taskRemindersEnabled: enabled,
          taskReminderHoursBefore: Number(hoursBefore) || 24,
        },
      });
      setShowConfig(false);
      onRefresh?.();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-bold text-slate-200 flex items-center gap-1.5">
            <span>🔔</span>
            <span>Task Reminders</span>
          </span>
          {!reminders.reminders_enabled ? (
            <span className="text-slate-500">Reminders paused</span>
          ) : (
            <>
              {overdueCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  {overdueCount} Overdue
                </span>
              )}
              {upcomingCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {upcomingCount} Due within {reminders.hours_before}h
                </span>
              )}
              {completedCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {completedCount} Completed (24h)
                </span>
              )}
              {overdueCount === 0 && upcomingCount === 0 && completedCount === 0 && (
                <span className="text-slate-400">All caught up — no urgent deadlines.</span>
              )}
            </>
          )}
        </div>

        <button
          onClick={() => setShowConfig((v) => !v)}
          className="text-xs text-cyan-400 hover:text-cyan-300 underline"
        >
          Configure Reminders
        </button>
      </div>

      {showConfig && (
        <form
          onSubmit={handleSaveConfig}
          className="pt-3 border-t border-slate-800 flex flex-wrap items-center gap-4 text-xs"
        >
          <label className="flex items-center gap-2 text-slate-300">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="rounded border-slate-600 text-cyan-500"
            />
            <span>Enable task deadline reminders</span>
          </label>
          <label className="flex items-center gap-2 text-slate-300">
            <span>Notify hours before deadline:</span>
            <input
              type="number"
              min={1}
              max={168}
              value={hoursBefore}
              onChange={(e) => setHoursBefore(e.target.value)}
              className="w-20 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-white"
            />
          </label>
          <button
            type="submit"
            disabled={saving}
            className="px-3 py-1.5 rounded-lg bg-cyan-500 text-slate-950 font-bold"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </form>
      )}
    </div>
  );
}
