import React, { useState, useEffect } from 'react';
import { getDeviceSessions, revokeDeviceSession, logoutAllDevices } from '../api/auth';
import { useAuth } from '../context/AuthContext';

export default function DeviceSessionsModal({ isOpen, onClose }) {
  const { logout } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [revokingId, setRevokingId] = useState(null);
  const [error, setError] = useState('');

  const loadSessions = async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await getDeviceSessions();
      setSessions(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Unable to fetch active device sessions.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadSessions();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleRevoke = async (id) => {
    setRevokingId(id);
    try {
      await revokeDeviceSession(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setError(err.message || 'Failed to revoke device session.');
    } finally {
      setRevokingId(null);
    }
  };

  const handleLogoutAll = async () => {
    if (!window.confirm('Are you sure you want to log out from all devices? You will need to sign in again.')) {
      return;
    }
    try {
      await logoutAllDevices();
      onClose();
      await logout();
    } catch (err) {
      setError(err.message || 'Failed to revoke all sessions.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <span className="text-xl">💻</span>
            <h2 className="font-bold text-white text-base">Active Device Sessions</h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white font-mono text-lg"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-500/30 text-rose-300 text-xs">
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-8 text-xs font-mono text-cyan-400 animate-pulse">
            Loading active sessions...
          </div>
        ) : sessions.length === 0 ? (
          <div className="text-center py-6 text-xs text-slate-400">
            No active device sessions found.
          </div>
        ) : (
          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-200">{s.ua_family}</span>
                    {s.is_current && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-cyan-950 border border-cyan-500/40 text-cyan-300 font-mono">
                        This Device
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Last active: {new Date(s.last_used_at).toLocaleDateString()}
                  </span>
                </div>

                {!s.is_current && (
                  <button
                    onClick={() => handleRevoke(s.id)}
                    disabled={revokingId === s.id}
                    className="px-2.5 py-1 rounded bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 font-mono text-[11px] transition"
                  >
                    {revokingId === s.id ? 'Revoking...' : 'Revoke'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-3">
          <button
            onClick={handleLogoutAll}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-xs transition"
          >
            Sign Out All Devices
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
