import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckSquare, Sparkles, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import { listSubjects } from '../api/subjects';
import {
  listTasks,
  createTask,
  getTask,
  updateTask,
  deleteTask,
  getTaskReminders,
  getCoachTaskRecommendations,
} from '../api/tasks';
import { setActiveTaskInStorage, computeTimeProgress } from '../lib/tasks/taskUtils';
import TaskFormModal from '../components/tasks/TaskFormModal';
import TaskDetailDrawer from '../components/tasks/TaskDetailDrawer';
import TaskRemindersBanner from '../components/tasks/TaskRemindersBanner';

const PRIORITY_STYLES = {
  urgent: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  high: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  medium: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
  low: 'bg-slate-700/60 text-slate-300 border-slate-600',
};

export default function TasksPage() {
  const { isAuthenticated } = useAuth();
  const { locale } = useI18n();
  const isBn = locale === 'bn';
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [reminders, setReminders] = useState(null);
  const [coachRecs, setCoachRecs] = useState(null);
  const [showCoachPanel, setShowCoachPanel] = useState(false);

  const [viewMode, setViewMode] = useState('list'); // 'list' | 'kanban'
  const [bucket, setBucket] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dueDateFilter, setDueDateFilter] = useState('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('priority');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);

  const fetchAll = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const params = { sort: sortBy };
      if (bucket !== 'all') params.bucket = bucket;
      if (subjectFilter) params.subject = subjectFilter;
      if (priorityFilter) params.priority = priorityFilter;
      if (statusFilter) params.status = statusFilter;
      if (dueDateFilter) params.due_date = dueDateFilter;
      if (search.trim()) params.search = search.trim();

      const [taskRes, subjRes, remRes] = await Promise.all([
        listTasks(params),
        listSubjects(),
        getTaskReminders(),
      ]);
      setTasks(taskRes.tasks || []);
      setStats(taskRes.stats || null);
      setSubjects(Array.isArray(subjRes) ? subjRes : subjRes?.results || []);
      setReminders(remRes);
    } catch (err) {
      setError(err.message || 'Failed to load task planner.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, bucket, subjectFilter, priorityFilter, statusFilter, dueDateFilter, search, sortBy]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  async function handleSaveTask(payload) {
    if (editingTask) {
      await updateTask(editingTask.id, payload);
      setSuccessMsg('Task updated.');
    } else {
      await createTask(payload);
      setSuccessMsg('Task created.');
    }
    setTimeout(() => setSuccessMsg(null), 2500);
    await fetchAll();
  }

  async function handleStatusChange(task, newStatus) {
    try {
      await updateTask(task.id, { status: newStatus });
      await fetchAll();
      if (selectedTask?.id === task.id) {
        const refreshed = await getTask(task.id);
        setSelectedTask(refreshed);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteTask(taskId) {
    if (!confirm('Delete this task? Linked study sessions will remain in your history.')) return;
    try {
      await deleteTask(taskId);
      if (selectedTask?.id === taskId) setSelectedTask(null);
      await fetchAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleOpenDrawer(task) {
    try {
      const fresh = await getTask(task.id);
      setSelectedTask(fresh);
    } catch {
      setSelectedTask(task);
    }
  }

  async function handleTaskMutated(taskId) {
    const fresh = await getTask(taskId);
    setSelectedTask(fresh);
    await fetchAll();
  }

  async function handleLoadCoachRecs() {
    setShowCoachPanel(true);
    try {
      const data = await getCoachTaskRecommendations();
      setCoachRecs(data);
    } catch (err) {
      setError(err.message || 'Failed to load AI Coach task recommendations.');
    }
  }

  function handleStartFocus(task) {
    setActiveTaskInStorage(task);
    navigate('/app');
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-slate-300 space-y-3">
        <div className="text-4xl">📋</div>
        <h1 className="text-2xl font-bold text-white">Smart Task Planner</h1>
        <p className="text-sm text-slate-400">
          Please sign in to create tasks, manage subtasks & checklists, and link focus sessions.
        </p>
      </div>
    );
  }

  return (
    <div className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 py-6 space-y-6 text-slate-100">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <CheckSquare className="w-5 h-5" />
            </span>
            <span>{isBn ? 'স্মার্ট টাস্ক প্ল্যানার' : 'Smart Task Planner'}</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {isBn
              ? 'পড়াশোনার কাজ ভাগ করুন, সাবটাস্ক তৈরি করুন এবং সরাসরি ফোকাস সেশন শুরু করুন।'
              : 'Plan study tasks, break them into subtasks, and launch focus sessions directly.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleLoadCoachRecs}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-indigo-500/40 bg-indigo-950/50 hover:bg-indigo-900/60 text-indigo-200 text-xs font-semibold transition hover:scale-105"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
            <span>{isBn ? 'AI টাস্ক পরামর্শ' : 'AI Task Advisor'}</span>
          </button>
          <button
            onClick={() => {
              setEditingTask(null);
              setIsFormOpen(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 text-xs font-bold shadow-lg shadow-cyan-500/20 hover:brightness-110 transition hover:scale-105"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? 'নতুন টাস্ক' : 'New Study Task'}</span>
          </button>
        </div>
      </div>

      {/* Notifications / Status */}
      {error && (
        <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/40 text-xs text-rose-300">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-xs text-emerald-300">
          {successMsg}
        </div>
      )}

      {/* Reminders Banner */}
      <TaskRemindersBanner reminders={reminders} onRefresh={fetchAll} />

      {/* Dashboard Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          {[
            { label: isBn ? 'আজকের টাস্ক' : "Today's Tasks", value: stats.today_count, bucketKey: 'today', color: 'text-cyan-400' },
            { label: isBn ? 'আসন্ন' : 'Upcoming', value: stats.upcoming_count, bucketKey: 'upcoming', color: 'text-indigo-400' },
            { label: isBn ? 'সময় উত্তীর্ণ' : 'Overdue', value: stats.overdue_count, bucketKey: 'overdue', color: 'text-rose-400' },
            { label: isBn ? 'জরুরি/উচ্চ' : 'High Priority', value: stats.high_priority_count, bucketKey: 'high_priority', color: 'text-amber-400' },
            { label: isBn ? 'সম্পন্ন' : 'Completed', value: stats.completed_count, bucketKey: 'completed', color: 'text-emerald-400' },
            { label: isBn ? 'সম্পন্ন হার' : 'Completion Rate', value: `${stats.completion_rate}%`, bucketKey: 'all', color: 'text-white' },
          ].map((card) => (
            <button
              key={card.label}
              onClick={() => setBucket(card.bucketKey)}
              className={`text-left p-3.5 rounded-2xl border transition ${
                bucket === card.bucketKey
                  ? 'border-cyan-500/50 bg-slate-900'
                  : 'border-slate-800 bg-slate-900/60 hover:bg-slate-900'
              }`}
            >
              <div className="text-[11px] text-slate-400 font-medium">{card.label}</div>
              <div className={`text-2xl font-extrabold mt-1 ${card.color}`}>{card.value}</div>
            </button>
          ))}
        </div>
      )}

      {/* AI Coach Recommendations Panel */}
      {showCoachPanel && (
        <div className="p-5 rounded-2xl border border-indigo-500/30 bg-slate-900/80 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <span>🤖</span>
                <span>AI Coach Task Prioritization & Study Duration Advisor</span>
              </h3>
              <p className="text-xs text-indigo-300 mt-0.5">{coachRecs?.summary || 'Analyzing your tasks...'}</p>
            </div>
            <button onClick={() => setShowCoachPanel(false)} className="text-xs text-slate-400 hover:text-white">
              ✕ Close
            </button>
          </div>

          {coachRecs?.recommendations?.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {coachRecs.recommendations.slice(0, 4).map((rec, idx) => (
                <div
                  key={rec.task_id}
                  className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">
                        #{idx + 1} {rec.title}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                        {rec.recommended_pomodoro_blocks}x{rec.recommended_block_minutes}m
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">{rec.reason}</p>
                    {rec.weekly_plan_slot && (
                      <div className="text-[10px] text-cyan-300 mt-1">
                        📅 Weekly Plan Match: {rec.weekly_plan_slot.day} ({rec.weekly_plan_slot.window})
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Controls: Filters, Search, Sort, View Switcher */}
      <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70 flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tasks..."
          className="flex-1 min-w-[180px] rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-white"
        />

        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white"
        >
          <option value="">All Subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white"
        >
          <option value="">All Priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white"
        >
          <option value="">All Statuses</option>
          <option value="todo">To Do</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>

        <input
          type="date"
          value={dueDateFilter}
          onChange={(e) => setDueDateFilter(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white"
        />

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white"
        >
          <option value="priority">Sort: Priority</option>
          <option value="deadline">Sort: Deadline</option>
          <option value="created_at">Sort: Newest</option>
        </select>

        <div className="flex rounded-xl border border-slate-700 overflow-hidden text-xs font-semibold">
          <button
            onClick={() => setViewMode('list')}
            className={`px-3 py-1.5 ${viewMode === 'list' ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
          >
            List
          </button>
          <button
            onClick={() => setViewMode('kanban')}
            className={`px-3 py-1.5 ${viewMode === 'kanban' ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
          >
            Kanban
          </button>
        </div>
      </div>

      {/* Task Content */}
      {loading ? (
        <div className="p-12 text-center text-slate-400 text-sm">Loading tasks...</div>
      ) : tasks.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-slate-800 bg-slate-900/50 space-y-3">
          <div className="text-3xl">✨</div>
          <h3 className="text-base font-bold text-white">No matching study tasks</h3>
          <p className="text-xs text-slate-400">Create a new task or adjust your filters.</p>
        </div>
      ) : viewMode === 'list' ? (
        <div className="space-y-3">
          {tasks.map((task) => {
            const timePct = computeTimeProgress(task.actual_focused_seconds, task.estimated_minutes);
            return (
              <div
                key={task.id}
                className="p-4 rounded-2xl border border-slate-800 bg-slate-900/80 hover:border-cyan-500/40 transition flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1 cursor-pointer" onClick={() => handleOpenDrawer(task)}>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border ${PRIORITY_STYLES[task.priority] || ''}`}>
                      {task.priority}
                    </span>
                    {task.subject_name && (
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-cyan-300">
                        {task.subject_name}
                      </span>
                    )}
                    <span className="text-[11px] text-slate-400 capitalize">{task.category?.replace('_', ' ')}</span>
                    {task.is_overdue && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300">
                        OVERDUE
                      </span>
                    )}
                  </div>
                  <h3 className={`text-base font-bold ${task.status === 'completed' ? 'line-through text-slate-500' : 'text-white'}`}>
                    {task.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                    <span>Subtasks: {task.subtask_progress?.completed || 0}/{task.subtask_progress?.total || 0}</span>
                    <span>Focus: {task.actual_focused_minutes || 0}m / {task.estimated_minutes}m ({timePct}%)</span>
                    {task.due_date && <span>Due: {task.due_date}</span>}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <select
                    value={task.status}
                    onChange={(e) => handleStatusChange(task, e.target.value)}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white"
                  >
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                  {task.status !== 'completed' && (
                    <button
                      onClick={() => handleStartFocus(task)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                    >
                      ▶ Focus
                    </button>
                  )}
                  <button
                    onClick={() => handleOpenDrawer(task)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
                  >
                    Details
                  </button>
                  <button
                    onClick={() => {
                      setEditingTask(task);
                      setIsFormOpen(true);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteTask(task.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-950/50 hover:bg-rose-900/60 text-xs text-rose-300"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Kanban Board */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { key: 'todo', title: 'To Do', accent: 'border-slate-700' },
            { key: 'in_progress', title: 'In Progress', accent: 'border-cyan-500/40' },
            { key: 'completed', title: 'Completed', accent: 'border-emerald-500/40' },
          ].map((col) => {
            const colTasks = tasks.filter((t) => t.status === col.key);
            return (
              <div key={col.key} className={`rounded-2xl border ${col.accent} bg-slate-900/60 p-4 space-y-3`}>
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h3 className="text-sm font-bold text-white">{col.title}</h3>
                  <span className="text-xs font-mono text-slate-400">{colTasks.length}</span>
                </div>
                <div className="space-y-2.5">
                  {colTasks.map((task) => (
                    <div
                      key={task.id}
                      className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border ${PRIORITY_STYLES[task.priority] || ''}`}>
                          {task.priority}
                        </span>
                        {task.subject_name && (
                          <span className="text-[10px] text-cyan-300 font-mono">{task.subject_name}</span>
                        )}
                      </div>
                      <div
                        onClick={() => handleOpenDrawer(task)}
                        className="text-sm font-semibold text-white cursor-pointer hover:text-cyan-300"
                      >
                        {task.title}
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>{task.subtask_progress?.completed || 0}/{task.subtask_progress?.total || 0} subtasks</span>
                        <span>{task.actual_focused_minutes || 0}m / {task.estimated_minutes}m</span>
                      </div>
                      <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-800/80">
                        <select
                          value={task.status}
                          onChange={(e) => handleStatusChange(task, e.target.value)}
                          className="rounded bg-slate-800 border border-slate-700 text-[11px] px-1.5 py-0.5 text-slate-200"
                        >
                          <option value="todo">To Do</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                        </select>
                        {task.status !== 'completed' && (
                          <button
                            onClick={() => handleStartFocus(task)}
                            className="text-[11px] px-2 py-0.5 rounded bg-emerald-600 text-white font-semibold"
                          >
                            ▶ Focus
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <TaskFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleSaveTask}
        subjects={subjects}
        initialTask={editingTask}
      />

      <TaskDetailDrawer
        task={selectedTask}
        onClose={() => setSelectedTask(null)}
        onTaskMutated={handleTaskMutated}
        onStartFocus={handleStartFocus}
      />
    </div>
  );
}
