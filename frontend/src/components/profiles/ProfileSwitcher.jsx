import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStudentProfiles } from '../../context/ProfileContext';
import { useI18n } from '../../i18n/I18nContext';
import { getStudentProfileSummary } from '../../api/profiles';

const AVATAR_OPTIONS = ['🎓', '🦊', '🚀', '🌟', '🦉', '🧠', '📚', '🎨'];

export default function ProfileSwitcher() {
  const { isAuthenticated, user } = useAuth();
  const { profiles, activeProfile, switchProfile, addProfile, editProfile, removeProfile } = useStudentProfiles();
  const { locale } = useI18n();
  const isBn = locale === 'bn';

  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isOpen]);
  const [showManageModal, setShowManageModal] = useState(false);
  const [editingProfile, setEditingProfile] = useState(null);

  const [displayName, setDisplayName] = useState('');
  const [avatar, setAvatar] = useState('🎓');
  const [dailyGoal, setDailyGoal] = useState(120);
  const [parentCanView, setParentCanView] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [summaryModalData, setSummaryModalData] = useState(null);

  if (!isAuthenticated || !activeProfile) return null;

  const isParent = user?.profile?.role === 'parent';

  function openCreate() {
    setEditingProfile(null);
    setDisplayName('');
    setAvatar('🦊');
    setDailyGoal(120);
    setParentCanView(true);
    setError(null);
    setShowManageModal(true);
    setIsOpen(false);
  }

  function openEdit(prof) {
    setEditingProfile(prof);
    setDisplayName(prof.display_name || '');
    setAvatar(prof.avatar || '🎓');
    setDailyGoal(prof.daily_goal_minutes || 120);
    setParentCanView(prof.parent_can_view ?? true);
    setError(null);
    setShowManageModal(true);
    setIsOpen(false);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!displayName.trim()) {
      setError('Display name is required.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const payload = {
        display_name: displayName.trim(),
        avatar,
        daily_goal_minutes: Math.max(10, Math.min(720, Number(dailyGoal) || 120)),
        parent_can_view: parentCanView,
      };
      if (editingProfile) {
        await editProfile(editingProfile.id, payload);
      } else {
        const created = await addProfile(payload);
        await switchProfile(created.id);
      }
      setShowManageModal(false);
    } catch (err) {
      setError(err.message || 'Failed to save profile.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(prof) {
    if (!confirm(`Delete student profile "${prof.display_name}" and its isolated study data?`)) return;
    setBusy(true);
    try {
      await removeProfile(prof.id);
      setShowManageModal(false);
    } catch (err) {
      setError(err.message || 'Could not delete profile.');
    } finally {
      setBusy(false);
    }
  }

  async function handleViewParentSummary(prof) {
    setIsOpen(false);
    setError(null);
    try {
      const summary = await getStudentProfileSummary(prof.id);
      setSummaryModalData(summary);
    } catch (err) {
      setError(err.message || 'Not authorized to view summary.');
    }
  }

  return (
    <div ref={dropdownRef} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/80 border border-slate-700 hover:border-cyan-400/50 text-xs font-medium text-slate-200 transition"
        title={isBn ? 'স্টুডেন্ট প্রোফাইল পরিবর্তন করুন' : 'Switch Student Profile'}
      >
        <span>{activeProfile.avatar || '🎓'}</span>
        <span className="max-w-[90px] truncate hidden sm:inline">{activeProfile.display_name}</span>
        <span className="text-[10px] text-slate-400">▾</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-700 bg-slate-950 p-2 shadow-2xl z-50 space-y-1">
          <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400">
            {isBn ? `স্টুডেন্ট প্রোফাইল (${profiles.length})` : `Student Profiles (${profiles.length})`}
          </div>
          {profiles.map((p) => {
            const isActive = p.id === activeProfile.id;
            return (
              <div
                key={p.id}
                className={`flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-xl text-xs transition ${
                  isActive ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30' : 'hover:bg-slate-900 text-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={async () => {
                    setIsOpen(false);
                    if (!isActive) await switchProfile(p.id);
                  }}
                  className="flex items-center gap-2 flex-1 text-left min-w-0"
                >
                  <span>{p.avatar || '🎓'}</span>
                  <span className="truncate font-semibold">{p.display_name}</span>
                  {isActive && <span className="text-[10px] text-emerald-400">●</span>}
                </button>
                <div className="flex items-center gap-1">
                  {isParent && (
                    <button
                      type="button"
                      onClick={() => handleViewParentSummary(p)}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300"
                      title="Parent Summary"
                    >
                      📊
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="text-[11px] text-slate-400 hover:text-white px-1"
                    title="Edit Profile"
                  >
                    ✎
                  </button>
                </div>
              </div>
            );
          })}
          <div className="pt-1 border-t border-slate-800">
            <button
              type="button"
              onClick={openCreate}
              className="w-full text-left px-2.5 py-1.5 rounded-xl text-xs text-cyan-300 hover:bg-slate-900 font-semibold"
            >
              {isBn ? '+ নতুন স্টুডেন্ট প্রোফাইল' : '+ Add Student Profile'}
            </button>
          </div>
        </div>
      )}

      {/* Create / Edit Profile Modal */}
      {showManageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-md rounded-2xl border border-cyan-500/30 bg-slate-950 p-6 text-slate-100 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-bold text-white">
              {editingProfile ? `Edit Profile: ${editingProfile.display_name}` : 'Create Student Profile'}
            </h3>

            {error && (
              <div className="p-2.5 rounded-xl bg-rose-950/50 border border-rose-500/40 text-xs text-rose-300">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs text-slate-400 mb-1">Display Name *</label>
              <input
                type="text"
                required
                maxLength={100}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g., Amina"
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Avatar</label>
              <div className="flex flex-wrap gap-2">
                {AVATAR_OPTIONS.map((av) => (
                  <button
                    key={av}
                    type="button"
                    onClick={() => setAvatar(av)}
                    className={`w-9 h-9 rounded-xl border text-lg flex items-center justify-center ${
                      avatar === av ? 'border-cyan-400 bg-cyan-500/20' : 'border-slate-700 bg-slate-900'
                    }`}
                  >
                    {av}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Daily Focus Goal (minutes)</label>
              <input
                type="number"
                min={10}
                max={720}
                value={dailyGoal}
                onChange={(e) => setDailyGoal(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={parentCanView}
                onChange={(e) => setParentCanView(e.target.checked)}
                className="rounded border-slate-600 text-cyan-500"
              />
              <span>Allow parent account summary view for this profile</span>
            </label>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              {editingProfile && !editingProfile.is_default ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDelete(editingProfile)}
                  className="text-xs text-rose-400 hover:text-rose-300"
                >
                  Delete Profile
                </button>
              ) : (
                <span />
              )}

              <div className="flex gap-2">
                <button type="button" onClick={() => setShowManageModal(false)} className="text-xs text-slate-400 px-3 py-1.5">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs"
                >
                  {busy ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Parent Summary Modal */}
      {summaryModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-indigo-500/30 bg-slate-950 p-6 text-slate-100 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>{summaryModalData.profile?.avatar}</span>
                <span>Parent Summary: {summaryModalData.profile?.display_name}</span>
              </h3>
              <button onClick={() => setSummaryModalData(null)} className="text-xs text-slate-400 hover:text-white">
                ✕
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-slate-400">Sessions</div>
                <div className="text-xl font-bold text-white mt-0.5">{summaryModalData.sessions_count}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-slate-400">Total Study</div>
                <div className="text-xl font-bold text-cyan-400 mt-0.5">{summaryModalData.total_study_minutes}m</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-slate-400">Avg Focus</div>
                <div className="text-xl font-bold text-emerald-400 mt-0.5">{summaryModalData.avg_focus_score}%</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-slate-400">Tasks Done</div>
                <div className="text-xl font-bold text-indigo-400 mt-0.5">
                  {summaryModalData.tasks_completed} / {summaryModalData.tasks_total}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
