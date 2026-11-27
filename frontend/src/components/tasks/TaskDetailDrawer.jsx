import React, { useState } from 'react';
import {
  createSubtask,
  updateSubtask,
  deleteSubtask,
  createChecklistItem,
  updateChecklistItem,
  deleteChecklistItem,
} from '../../api/tasks';
import { computeItemsProgress, computeTimeProgress } from '../../lib/tasks/taskUtils';

export default function TaskDetailDrawer({ task, onClose, onTaskMutated, onStartFocus }) {
  const [newSubtask, setNewSubtask] = useState('');
  const [editingSubtaskId, setEditingSubtaskId] = useState(null);
  const [editingSubtaskTitle, setEditingSubtaskTitle] = useState('');

  const [newChecklist, setNewChecklist] = useState('');
  const [editingCheckId, setEditingCheckId] = useState(null);
  const [editingCheckText, setEditingCheckText] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  if (!task) return null;

  const subtaskProg = computeItemsProgress(task.subtasks || []);
  const checklistProg = computeItemsProgress(task.checklist_items || []);
  const timePct = computeTimeProgress(task.actual_focused_seconds, task.estimated_minutes);

  async function runAction(fn) {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await onTaskMutated(task.id);
    } catch (err) {
      setError(err.message || 'Operation failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-xl bg-slate-950 border-l border-cyan-500/30 h-full overflow-y-auto p-6 text-slate-100 space-y-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              {task.subject_name && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  {task.subject_name}
                </span>
              )}
              <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                {task.priority}
              </span>
              {task.is_overdue && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  OVERDUE
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-white mt-2">{task.title}</h2>
            {task.description && <p className="text-xs text-slate-400 mt-1">{task.description}</p>}
          </div>

          <button onClick={onClose} className="text-slate-400 hover:text-white px-2 py-1 text-sm">
            ✕
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/40 text-xs text-rose-300">
            {error}
          </div>
        )}

        {/* Focus Time Progress + Start Focus CTA */}
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-400 font-semibold uppercase">Focused vs Estimated Time</div>
              <div className="text-sm font-bold text-white mt-0.5">
                {task.actual_focused_minutes || 0}m / {task.estimated_minutes}m ({timePct}%)
              </div>
            </div>
            <button
              onClick={() => onStartFocus(task)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 hover:brightness-110 transition"
            >
              ▶ Start Focus Session
            </button>
          </div>
          <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              style={{ width: `${timePct}%` }}
              className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all"
            />
          </div>
        </div>

        {/* Subtasks Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">
              Subtasks ({subtaskProg.completed}/{subtaskProg.total} — {subtaskProg.percentage}%)
            </h3>
          </div>
          <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              style={{ width: `${subtaskProg.percentage}%` }}
              className="h-full bg-indigo-500 transition-all"
            />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newSubtask.trim()) return;
              runAction(async () => {
                await createSubtask(task.id, { title: newSubtask.trim() });
                setNewSubtask('');
              });
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={newSubtask}
              onChange={(e) => setNewSubtask(e.target.value)}
              placeholder="Add a subtask..."
              className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
            >
              + Add
            </button>
          </form>

          <div className="space-y-2">
            {(task.subtasks || []).map((st) => (
              <div
                key={st.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900/70 border border-slate-800"
              >
                <div className="flex items-center gap-2.5 flex-1 min-w-0">
                  <input
                    type="checkbox"
                    checked={st.is_completed}
                    disabled={busy}
                    onChange={() =>
                      runAction(() => updateSubtask(task.id, st.id, { is_completed: !st.is_completed }))
                    }
                    className="rounded border-slate-600 text-cyan-500"
                  />
                  {editingSubtaskId === st.id ? (
                    <input
                      type="text"
                      value={editingSubtaskTitle}
                      onChange={(e) => setEditingSubtaskTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          runAction(async () => {
                            await updateSubtask(task.id, st.id, { title: editingSubtaskTitle });
                            setEditingSubtaskId(null);
                          });
                        }
                      }}
                      className="flex-1 bg-slate-800 border border-cyan-500/40 rounded px-2 py-1 text-xs text-white"
                      autoFocus
                    />
                  ) : (
                    <span
                      className={`text-xs truncate ${
                        st.is_completed ? 'line-through text-slate-500' : 'text-slate-200'
                      }`}
                    >
                      {st.title}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  {editingSubtaskId === st.id ? (
                    <button
                      onClick={() =>
                        runAction(async () => {
                          await updateSubtask(task.id, st.id, { title: editingSubtaskTitle });
                          setEditingSubtaskId(null);
                        })
                      }
                      className="text-emerald-400 hover:text-emerald-300"
                    >
                      Save
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setEditingSubtaskId(st.id);
                        setEditingSubtaskTitle(st.title);
                      }}
                      className="text-slate-400 hover:text-white"
                    >
                      Edit
                    </button>
                  )}
                  <button
                    onClick={() => runAction(() => deleteSubtask(task.id, st.id))}
                    className="text-rose-400 hover:text-rose-300"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Checklist Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">
              Checklist ({checklistProg.completed}/{checklistProg.total})
            </h3>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newChecklist.trim()) return;
              runAction(async () => {
                await createChecklistItem(task.id, { text: newChecklist.trim() });
                setNewChecklist('');
              });
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={newChecklist}
              onChange={(e) => setNewChecklist(e.target.value)}
              placeholder="Add checklist item..."
              className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white"
            >
              + Item
            </button>
          </form>

          <div className="space-y-1.5">
            {(task.checklist_items || []).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-900/50 border border-slate-800/80"
              >
                <div className="flex items-center gap-2.5 flex-1 min-w-0">
                  <input
                    type="checkbox"
                    checked={item.is_completed}
                    disabled={busy}
                    onChange={() =>
                      runAction(() =>
                        updateChecklistItem(task.id, item.id, { is_completed: !item.is_completed })
                      )
                    }
                    className="rounded border-slate-600 text-emerald-500"
                  />
                  {editingCheckId === item.id ? (
                    <input
                      type="text"
                      value={editingCheckText}
                      onChange={(e) => setEditingCheckText(e.target.value)}
                      className="flex-1 bg-slate-800 border border-cyan-500/40 rounded px-2 py-1 text-xs text-white"
                      autoFocus
                    />
                  ) : (
                    <span
                      className={`text-xs truncate ${
                        item.is_completed ? 'line-through text-slate-500' : 'text-slate-300'
                      }`}
                    >
                      {item.text}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  {editingCheckId === item.id ? (
                    <button
                      onClick={() =>
                        runAction(async () => {
                          await updateChecklistItem(task.id, item.id, { text: editingCheckText });
                          setEditingCheckId(null);
                        })
                      }
                      className="text-emerald-400"
                    >
                      Save
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setEditingCheckId(item.id);
                        setEditingCheckText(item.text);
                      }}
                      className="text-slate-400 hover:text-white"
                    >
                      Edit
                    </button>
                  )}
                  <button
                    onClick={() => runAction(() => deleteChecklistItem(task.id, item.id))}
                    className="text-rose-400 hover:text-rose-300"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Linked Focus Sessions */}
        <div className="space-y-2 pt-2 border-t border-slate-800">
          <h3 className="text-sm font-bold text-white">
            Completed Focus Sessions ({(task.linked_sessions || []).length})
          </h3>
          {(task.linked_sessions || []).length === 0 ? (
            <p className="text-xs text-slate-500">
              No focus sessions recorded for this task yet. Click "Start Focus Session" above to begin!
            </p>
          ) : (
            <div className="space-y-2">
              {task.linked_sessions.map((sess) => (
                <div
                  key={sess.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 text-xs"
                >
                  <div>
                    <div className="text-slate-200 font-medium">
                      {new Date(sess.started_at).toLocaleString()}
                    </div>
                    <div className="text-slate-500">
                      Duration: {Math.round((sess.duration_seconds || 0) / 60)}m
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-mono">
                    {Math.round(sess.focus_score || 0)}% Focus
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
