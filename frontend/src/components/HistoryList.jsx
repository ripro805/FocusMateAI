import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext.jsx';
import { useSync } from '../context/SyncContext.jsx';
import * as sessionsApi from '../api/sessions.js';
import * as authApi from '../api/auth.js';

function formatDuration(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s < 10 ? '0' : ''}${s}s`;
}

export default function HistoryList({ isOpen, onClose }) {
  const { isAuthenticated } = useAuth();
  const { getGuestSessions, removeSession } = useSync();
  const [sessions, setSessions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingNotesId, setEditingNotesId] = useState(null);
  const [editedNotes, setEditedNotes] = useState('');

  const loadSessions = useCallback(async () => {
    setIsLoading(true);
    try {
      if (isAuthenticated) {
        const res = await sessionsApi.listSessions();
        setSessions(res && res.results ? res.results : Array.isArray(res) ? res : []);
      } else {
        const local = await getGuestSessions();
        // Sort descending by started_at
        local.sort((a, b) => new Date(b.started_at) - new Date(a.started_at));
        setSessions(local);
      }
    } catch (err) {
      console.warn('[HistoryList] Error fetching sessions:', err);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, getGuestSessions]);

  useEffect(() => {
    if (isOpen) {
      loadSessions();
    }
  }, [isOpen, loadSessions]);

  if (!isOpen) return null;

  const handleDelete = async (id, clientId) => {
    if (!confirm('Are you sure you want to delete this session?')) return;
    const targetId = isAuthenticated ? id : clientId;
    await removeSession(targetId, !isAuthenticated);
    setSessions((prev) => prev.filter((s) => (isAuthenticated ? s.id !== id : s.client_id !== clientId)));
  };

  const handleSaveNotes = async (session) => {
    if (isAuthenticated) {
      try {
        await sessionsApi.updateSession(session.id, { notes: editedNotes });
        setSessions((prev) =>
          prev.map((s) => (s.id === session.id ? { ...s, notes: editedNotes } : s))
        );
      } catch (e) {
        alert('Failed to update notes');
      }
    }
    setEditingNotesId(null);
  };

  const handleExportCSV = async () => {
    try {
      if (isAuthenticated) {
        await sessionsApi.downloadSessionsCSV();
      } else {
        // Build simple CSV for guest
        const headers = ['client_id', 'started_at', 'ended_at', 'duration_seconds', 'focused_seconds', 'notes'];
        const rows = sessions.map((s) => [
          s.client_id,
          s.started_at,
          s.ended_at,
          s.duration_seconds,
          s.focused_seconds,
          `"${(s.notes || '').replace(/"/g, '""')}"`,
        ]);
        const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `guest_sessions_${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
      }
    } catch (e) {
      alert('CSV export failed: ' + e.message);
    }
  };

  const handleExportJSON = async () => {
    try {
      let exportDataObj = null;
      if (isAuthenticated) {
        exportDataObj = await authApi.exportData();
      } else {
        exportDataObj = {
          format: 'FocusMate AI Guest Export',
          exported_at: new Date().toISOString(),
          sessions,
        };
      }
      const blob = new Blob([JSON.stringify(exportDataObj, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `focusmate_data_${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert('JSON export failed: ' + e.message);
    }
  };

  const filteredSessions = sessions.filter((s) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    const notesMatch = s.notes && s.notes.toLowerCase().includes(term);
    const subMatch = s.subject_name && s.subject_name.toLowerCase().includes(term);
    return notesMatch || subMatch;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="w-full max-w-3xl rounded-3xl border border-cyan-500/30 bg-slate-900/95 p-6 md:p-8 shadow-2xl shadow-cyan-950/50 text-slate-100 my-8 flex flex-col max-h-[85vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <span>📚</span>
              <span>স্টাডি হিস্ট্রি • Study History</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {isAuthenticated
                ? 'ক্লাউডে সংরক্ষিত আপনার বিগত সেশনসমূহ'
                : 'লোকাল গেস্ট স্টোরেজে সংরক্ষিত সেশনসমূহ'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 hover:text-white transition"
          >
            ✕
          </button>
        </div>

        {/* Toolbar: Search & Export buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 my-4">
          <input
            type="text"
            placeholder="নোট বা বিষয় দিয়ে খুঁজুন..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full sm:w-64 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
          />
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              onClick={handleExportCSV}
              className="px-3 py-1.5 rounded-xl border border-cyan-500/30 bg-cyan-950/40 text-cyan-300 text-xs font-semibold hover:bg-cyan-900/50 transition flex items-center gap-1.5"
            >
              <span>📊</span>
              <span>Export CSV</span>
            </button>
            <button
              onClick={handleExportJSON}
              className="px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-800 text-slate-200 text-xs font-semibold hover:bg-slate-750 transition flex items-center gap-1.5"
            >
              <span>💾</span>
              <span>Export JSON</span>
            </button>
          </div>
        </div>

        {/* Session List */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {isLoading ? (
            <div className="py-12 text-center text-slate-400 text-sm">
              লোড হচ্ছে...
            </div>
          ) : filteredSessions.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-sm">
              কোনো স্টাডি সেশন পাওয়া যায়নি। একটি নতুন সেশন শুরু করুন!
            </div>
          ) : (
            filteredSessions.map((session) => {
              const startDt = new Date(session.started_at);
              const dateStr = startDt.toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });
              const timeStr = startDt.toLocaleTimeString(undefined, {
                hour: '2-digit',
                minute: '2-digit',
              });

              const isEditing = editingNotesId === session.id;

              return (
                <div
                  key={session.id || session.client_id}
                  className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 hover:border-slate-700 transition space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full flex-shrink-0"
                        style={{ backgroundColor: session.subject_color || '#3B82F6' }}
                      />
                      <span className="text-sm font-bold text-white">
                        {session.subject_name || 'সাধারণ স্টাডি'}
                      </span>
                      <span className="text-xs text-slate-400">
                        • {dateStr}, {timeStr}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-cyan-950 border border-cyan-500/40 text-cyan-300 font-bold text-xs">
                        {session.focus_score != null ? `${session.focus_score}%` : 'N/A'}
                      </span>
                      <button
                        onClick={() => handleDelete(session.id, session.client_id)}
                        className="text-slate-500 hover:text-red-400 text-sm p-1 rounded transition"
                        title="Delete session"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                    <div>
                      সময়কাল: <span className="text-slate-200 font-medium">{formatDuration(session.duration_seconds)}</span>
                    </div>
                    <div>
                      ফোকাস: <span className="text-emerald-400 font-medium">{formatDuration(session.focused_seconds)}</span>
                    </div>
                    <div>
                      রিডিং: <span className="text-blue-400 font-medium">{formatDuration(session.reading_seconds)}</span>
                    </div>
                    <div>
                      অন্যমনস্ক: <span className="text-amber-400 font-medium">{formatDuration(session.distracted_seconds)}</span>
                    </div>
                    <div>
                      ঘুমঘুম: <span className="text-rose-400 font-medium">{formatDuration(session.drowsy_seconds)}</span>
                    </div>
                  </div>

                  {/* Notes */}
                  <div className="pt-2 border-t border-slate-900 flex items-center justify-between text-xs">
                    {isEditing ? (
                      <div className="flex items-center gap-2 w-full">
                        <input
                          type="text"
                          value={editedNotes}
                          onChange={(e) => setEditedNotes(e.target.value)}
                          className="flex-1 px-2 py-1 bg-slate-900 border border-slate-700 rounded text-xs text-white"
                        />
                        <button
                          onClick={() => handleSaveNotes(session)}
                          className="px-2 py-1 bg-cyan-500 text-slate-950 font-bold rounded text-xs"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingNotesId(null)}
                          className="text-slate-400 px-1"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between w-full">
                        <span className="text-slate-400 italic">
                          {session.notes || 'কোনো নোট নেই'}
                        </span>
                        {isAuthenticated && (
                          <button
                            onClick={() => {
                              setEditingNotesId(session.id);
                              setEditedNotes(session.notes || '');
                            }}
                            className="text-slate-500 hover:text-cyan-400 transition"
                          >
                            ✏️ সম্পাদনা
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </motion.div>
    </div>
  );
}
