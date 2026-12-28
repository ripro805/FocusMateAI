import React, { useState, useEffect, useCallback } from 'react';
import { CalendarDays, Sparkles, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import { listSubjects } from '../api/subjects';
import { listTasks } from '../api/tasks';
import {
  getScheduledBlocks,
  createScheduledBlock,
  updateScheduledBlock,
  deleteScheduledBlock,
  generateSmartSchedule,
  approveScheduleBlocks,
  downloadScheduleICS,
  importScheduleICS,
  getCalendarConnections,
  getCalendarAuthUrl,
  completeCalendarOAuthCallback,
  disconnectCalendar,
  syncCalendar,
} from '../api/scheduling';

export default function SchedulePage() {
  const { isAuthenticated, user, updateUserProfile } = useAuth();
  const { locale } = useI18n();
  const isBn = locale === 'bn';

  const [blocks, setBlocks] = useState([]);
  const [dna, setDna] = useState(null);
  const [connections, setConnections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [remoteEvents, setRemoteEvents] = useState([]);

  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  // Manual block creation state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newStart, setNewStart] = useState('');
  const [newEnd, setNewEnd] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newTask, setNewTask] = useState('');

  // Reschedule modal state
  const [editingBlock, setEditingBlock] = useState(null);
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');
  const [editTitle, setEditTitle] = useState('');

  const autoSyncEnabled = Boolean(user?.profile?.settings?.calendarAutoSync);

  const loadScheduleData = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [schedRes, connRes, subjRes, taskRes] = await Promise.all([
        getScheduledBlocks(),
        getCalendarConnections(),
        listSubjects(),
        listTasks(),
      ]);
      setBlocks(schedRes.blocks || []);
      setDna(schedRes.productivity_dna || null);
      setConnections(Array.isArray(connRes) ? connRes : []);
      setSubjects(Array.isArray(subjRes) ? subjRes : subjRes?.results || []);
      setTasks(taskRes.tasks || []);
    } catch (err) {
      setError(err.message || 'Failed to load smart schedule.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    // Handle OAuth callback query params if returning from Google/Outlook
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const state = params.get('state');
    const provider = params.get('provider');
    if (code && state && provider && isAuthenticated) {
      completeCalendarOAuthCallback(provider, code, state)
        .then(() => {
          setNotice(`${provider.toUpperCase()} Calendar connected successfully.`);
          window.history.replaceState({}, document.title, window.location.pathname);
          loadScheduleData();
        })
        .catch((err) => setError(err.message || 'OAuth callback failed.'));
    } else {
      loadScheduleData();
    }
  }, [isAuthenticated, loadScheduleData]);

  async function handleGenerateSchedule() {
    setBusyAction(true);
    setError(null);
    try {
      const res = await generateSmartSchedule({ auto_confirm: autoSyncEnabled });
      setNotice(`Generated ${res.created_count} non-overlapping AI study blocks.`);
      await loadScheduleData();
    } catch (err) {
      setError(err.message || 'Failed to generate schedule.');
    } finally {
      setBusyAction(false);
    }
  }

  async function handleApproveAllProposed() {
    const proposedIds = blocks.filter((b) => b.status === 'proposed').map((b) => b.id);
    if (proposedIds.length === 0) return;
    setBusyAction(true);
    try {
      const res = await approveScheduleBlocks(proposedIds);
      setNotice(`Approved ${res.approved_count} study blocks.`);
      await loadScheduleData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyAction(false);
    }
  }

  async function handleToggleAutoSync() {
    const current = user?.profile?.settings || {};
    await updateUserProfile({
      settings: { ...current, calendarAutoSync: !autoSyncEnabled },
    });
  }

  async function handleConnectProvider(providerName) {
    setError(null);
    try {
      const redirectUri = `${window.location.origin}/app/schedule?provider=${providerName}`;
      const res = await getCalendarAuthUrl(providerName, redirectUri);
      if (res.authorize_url) {
        window.location.href = res.authorize_url;
      }
    } catch (err) {
      setError(err.message || `Could not start ${providerName} OAuth.`);
    }
  }

  async function handleSyncProvider(providerName) {
    setBusyAction(true);
    setError(null);
    try {
      const res = await syncCalendar(providerName);
      setRemoteEvents(res.remote_events || []);
      setNotice(
        `${providerName.toUpperCase()} sync complete: ${res.stats.created} created, ${res.stats.updated} updated, ${res.stats.conflicts} conflicts.`
      );
      await loadScheduleData();
    } catch (err) {
      setError(err.message || `${providerName} sync failed.`);
    } finally {
      setBusyAction(false);
    }
  }

  async function handleDisconnectProvider(providerName) {
    if (!confirm(`Disconnect ${providerName} calendar and revoke tokens?`)) return;
    try {
      await disconnectCalendar(providerName);
      setNotice(`${providerName.toUpperCase()} disconnected.`);
      await loadScheduleData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleImportICSFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setBusyAction(true);
    setError(null);
    try {
      const res = await importScheduleICS(text);
      setNotice(`Imported ${res.imported_count} events from .ics (${res.skipped_duplicates} duplicates skipped).`);
      await loadScheduleData();
    } catch (err) {
      setError(err.message || 'Invalid .ics file.');
    } finally {
      setBusyAction(false);
      e.target.value = '';
    }
  }

  async function handleCreateManualBlock(e) {
    e.preventDefault();
    setBusyAction(true);
    setError(null);
    try {
      await createScheduledBlock({
        title: newTitle.trim(),
        start_at: new Date(newStart).toISOString(),
        end_at: new Date(newEnd).toISOString(),
        subject: newSubject ? Number(newSubject) : null,
        task: newTask || null,
        source: 'manual',
        status: 'confirmed',
      });
      setShowCreateModal(false);
      setNewTitle('');
      await loadScheduleData();
    } catch (err) {
      setError(err.message || 'Failed to create study block.');
    } finally {
      setBusyAction(false);
    }
  }

  async function handleSaveReschedule(e) {
    e.preventDefault();
    if (!editingBlock) return;
    setBusyAction(true);
    try {
      await updateScheduledBlock(editingBlock.id, {
        title: editTitle.trim(),
        start_at: new Date(editStart).toISOString(),
        end_at: new Date(editEnd).toISOString(),
      });
      setEditingBlock(null);
      setNotice('Study block rescheduled.');
      await loadScheduleData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyAction(false);
    }
  }

  async function handleCancelBlock(block) {
    try {
      await updateScheduledBlock(block.id, { status: 'cancelled' });
      await loadScheduleData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteBlock(blockId) {
    try {
      await deleteScheduledBlock(blockId);
      await loadScheduleData();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-slate-300 space-y-3">
        <div className="text-4xl">📅</div>
        <h1 className="text-2xl font-bold text-white">Smart Scheduling & Calendar</h1>
        <p className="text-sm text-slate-400">
          Sign in to generate AI schedules tailored to your Productivity DNA and sync with Google or Outlook Calendar.
        </p>
      </div>
    );
  }

  const proposedCount = blocks.filter((b) => b.status === 'proposed').length;
  const connMap = Object.fromEntries(connections.map((c) => [c.provider, c]));

  return (
    <div className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 py-6 space-y-6 text-slate-100">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <CalendarDays className="w-5 h-5" />
            </span>
            <span>{isBn ? 'স্মার্ট শিডিউলিং ও ক্যালেন্ডার' : 'Smart Scheduling & Calendar Sync'}</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {isBn
              ? 'আপনার Productivity DNA, টাস্ক ও ক্যালেন্ডারের ওপর ভিত্তি করে তৈরি সাপ্তাহিক স্টাডি প্ল্যান।'
              : 'Personalized weekly study blocks powered by your Productivity DNA, tasks, and external calendar availability.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold transition hover:scale-105"
          >
            <Plus className="w-3.5 h-3.5 text-cyan-400" />
            <span>{isBn ? 'ম্যানুয়াল ব্লক' : 'Manual Block'}</span>
          </button>
          <button
            onClick={handleGenerateSchedule}
            disabled={busyAction}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 text-xs font-bold shadow-lg shadow-cyan-500/20 disabled:opacity-50 transition hover:scale-105"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isBn ? 'AI স্মার্ট শিডিউল তৈরি করুন' : 'Generate AI Smart Schedule'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/40 text-xs text-rose-300">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-xs text-emerald-300">
          {notice}
        </div>
      )}

      {/* Personal Productivity DNA Summary */}
      {dna && (
        <div className="p-4 rounded-2xl border border-cyan-500/25 bg-slate-900/80 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <span className="text-slate-400 uppercase font-semibold">Chronotype</span>
            <div className="text-base font-bold text-cyan-300 capitalize mt-0.5">
              {dna.chronotype?.replace('_', ' ')}
            </div>
          </div>
          <div>
            <span className="text-slate-400 uppercase font-semibold">Peak Focus Hours</span>
            <div className="text-base font-bold text-white font-mono mt-0.5">
              {(dna.peak_hours || []).map((h) => `${String(h).padStart(2, '0')}:00`).join(' • ')}
            </div>
          </div>
          <div>
            <span className="text-slate-400 uppercase font-semibold">Adaptive Study / Break Block</span>
            <div className="text-base font-bold text-emerald-400 mt-0.5">
              {dna.recommended_block_minutes}m focus / {dna.recommended_break_minutes}m break
            </div>
          </div>
        </div>
      )}

      {/* Calendar Integrations & .ics File Support */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {['google', 'outlook'].map((prov) => {
          const conn = connMap[prov];
          const isConnected = conn?.status === 'connected';
          const needsReconnect = conn && ['expired', 'revoked'].includes(conn.status);
          return (
            <div key={prov} className="p-4 rounded-2xl border border-slate-800 bg-slate-900/75 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-bold text-sm text-white capitalize flex items-center gap-2">
                  <span>{prov === 'google' ? '🗓️' : '📘'}</span>
                  <span>{prov === 'google' ? 'Google Calendar' : 'Outlook Calendar'}</span>
                </div>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                    isConnected
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : needsReconnect
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {conn?.status || 'disconnected'}
                </span>
              </div>

              {conn?.last_sync_error && (
                <div className="text-[11px] text-rose-300 bg-rose-950/40 p-2 rounded-lg">
                  {conn.last_sync_error}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {!isConnected ? (
                  <button
                    onClick={() => handleConnectProvider(prov)}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                  >
                    {needsReconnect ? 'Reconnect Account' : 'Connect Account'}
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => handleSyncProvider(prov)}
                      disabled={busyAction}
                      className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 text-xs font-semibold"
                    >
                      🔄 Sync Now
                    </button>
                    <button
                      onClick={() => handleDisconnectProvider(prov)}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-950/60 text-slate-300 hover:text-rose-300 text-xs"
                    >
                      Disconnect
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}

        {/* Separate .ics File Import/Export Card */}
        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/75 space-y-3">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm text-white flex items-center gap-2">
              <span>📄</span>
              <span>iCalendar (.ics) File</span>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
              Offline File
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            Import or export standard .ics files (separate from live OAuth calendar sync).
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={downloadScheduleICS}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white"
            >
              ⬇ Export .ics
            </button>
            <label className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-cyan-300 cursor-pointer">
              ⬆ Import .ics
              <input type="file" accept=".ics,text/calendar" onChange={handleImportICSFile} className="hidden" />
            </label>
          </div>
        </div>
      </div>

      {/* Review & Approval Bar */}
      <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70 flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={autoSyncEnabled}
            onChange={handleToggleAutoSync}
            className="rounded border-slate-600 text-cyan-500"
          />
          <span>Auto-confirm AI-proposed blocks (otherwise review & approve manually before external sync)</span>
        </label>

        {proposedCount > 0 && (
          <button
            onClick={handleApproveAllProposed}
            disabled={busyAction}
            className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
          >
            ✓ Approve {proposedCount} Proposed Block(s)
          </button>
        )}
      </div>

      {/* Scheduled Blocks List */}
      {loading ? (
        <div className="p-12 text-center text-slate-400 text-sm">Loading schedule...</div>
      ) : blocks.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-slate-800 bg-slate-900/50 space-y-2">
          <div className="text-3xl">🗓️</div>
          <h3 className="text-base font-bold text-white">No study blocks scheduled yet</h3>
          <p className="text-xs text-slate-400">
            Click "Generate AI Smart Schedule" to build a non-overlapping weekly plan from your tasks & Productivity DNA.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {blocks.map((blk) => (
            <div
              key={blk.id}
              className={`p-4 rounded-2xl border transition flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                blk.has_conflict
                  ? 'border-rose-500/50 bg-rose-950/20'
                  : blk.status === 'cancelled'
                  ? 'border-slate-800/60 bg-slate-900/40 opacity-60'
                  : 'border-slate-800 bg-slate-900/80'
              }`}
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full ${
                      blk.status === 'confirmed'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : blk.status === 'proposed'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {blk.status}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">{blk.source}</span>
                  {blk.sync_status !== 'not_synced' && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300">
                      {blk.external_provider}: {blk.sync_status}
                    </span>
                  )}
                  {blk.has_conflict && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300">
                      ⚠ {blk.conflict_summary}
                    </span>
                  )}
                </div>

                <h3 className="text-base font-bold text-white">{blk.title}</h3>
                <div className="text-xs text-cyan-300 font-mono">
                  {new Date(blk.start_at).toLocaleString()} → {new Date(blk.end_at).toLocaleTimeString()} ({blk.timezone_name})
                </div>
                {blk.ai_reason && (
                  <div className="text-[11px] text-slate-400">
                    💡 {blk.ai_reason}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {blk.status === 'proposed' && (
                  <button
                    onClick={() => approveScheduleBlocks([blk.id]).then(loadScheduleData)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                  >
                    Approve
                  </button>
                )}
                {blk.status !== 'cancelled' && (
                  <button
                    onClick={() => {
                      setEditingBlock(blk);
                      setEditTitle(blk.title);
                      setEditStart(blk.start_at.slice(0, 16));
                      setEditEnd(blk.end_at.slice(0, 16));
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
                  >
                    Reschedule
                  </button>
                )}
                {blk.status !== 'cancelled' && (
                  <>
                    <a
                      href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
                        blk.title
                      )}&dates=${new Date(blk.start_at)
                        .toISOString()
                        .replace(/[-:]/g, '')
                        .replace(/\.\d{3}Z$/, 'Z')}/${new Date(blk.end_at)
                        .toISOString()
                        .replace(/[-:]/g, '')
                        .replace(/\.\d{3}Z$/, 'Z')}&details=${encodeURIComponent(
                        blk.ai_reason || 'FocusMate AI Study Session'
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-indigo-950/60 border border-slate-700/70 text-xs text-cyan-300"
                      title="Open in Google Calendar (No OAuth required)"
                    >
                      + Google Cal
                    </a>
                    <button
                      onClick={() => handleCancelBlock(blk)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-amber-950/60 text-xs text-amber-300"
                    >
                      Cancel
                    </button>
                  </>
                )}
                <button
                  onClick={() => handleDeleteBlock(blk.id)}
                  className="px-2.5 py-1.5 rounded-lg bg-rose-950/50 hover:bg-rose-900/60 text-xs text-rose-300"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Remote Availability Preview */}
      {remoteEvents.length > 0 && (
        <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/70 space-y-2">
          <h3 className="text-xs font-bold uppercase text-slate-400">Fetched External Calendar Events</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {remoteEvents.slice(0, 6).map((ev) => (
              <div key={ev.id} className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-xs">
                <div className="font-semibold text-white truncate">{ev.summary}</div>
                <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                  {new Date(ev.start_iso).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Manual Block Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleCreateManualBlock}
            className="w-full max-w-md rounded-2xl border border-cyan-500/30 bg-slate-900 p-6 space-y-4"
          >
            <h3 className="text-lg font-bold text-white">Add Manual Study Block</h3>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Study block title"
              className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Start</label>
                <input
                  type="datetime-local"
                  required
                  value={newStart}
                  onChange={(e) => setNewStart(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 px-2 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">End</label>
                <input
                  type="datetime-local"
                  required
                  value={newEnd}
                  onChange={(e) => setNewEnd(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 px-2 py-2 text-xs text-white"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                className="rounded-xl border border-slate-700 bg-slate-800 px-2 py-2 text-xs text-white"
              >
                <option value="">No Subject</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
              <select
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                className="rounded-xl border border-slate-700 bg-slate-800 px-2 py-2 text-xs text-white"
              >
                <option value="">No Task</option>
                {tasks.map((t) => (
                  <option key={t.id} value={t.id}>{t.title}</option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowCreateModal(false)} className="text-xs text-slate-400 px-3 py-1.5">
                Cancel
              </button>
              <button type="submit" disabled={busyAction} className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs">
                Save Block
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reschedule Modal */}
      {editingBlock && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleSaveReschedule}
            className="w-full max-w-md rounded-2xl border border-cyan-500/30 bg-slate-900 p-6 space-y-4"
          >
            <h3 className="text-lg font-bold text-white">Reschedule Study Block</h3>
            <input
              type="text"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="datetime-local"
                required
                value={editStart}
                onChange={(e) => setEditStart(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-2 py-2 text-xs text-white"
              />
              <input
                type="datetime-local"
                required
                value={editEnd}
                onChange={(e) => setEditEnd(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-2 py-2 text-xs text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingBlock(null)} className="text-xs text-slate-400 px-3 py-1.5">
                Cancel
              </button>
              <button type="submit" disabled={busyAction} className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
