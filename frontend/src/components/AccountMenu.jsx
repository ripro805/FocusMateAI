import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  UserCog,
  School,
  Building2,
  CreditCard,
  History,
  MonitorSmartphone,
  MessageSquare,
  KeyRound,
  AlertTriangle,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../i18n/I18nContext.jsx';
import * as authApi from '../api/auth.js';
import DeviceSessionsModal from './DeviceSessionsModal.jsx';
import FeedbackModal from './FeedbackModal.jsx';

export default function AccountMenu({ onOpenAuth, onOpenHistory }) {
  const { user, isAuthenticated, logout, updateUserProfile } = useAuth();
  const { locale } = useI18n();
  const isBn = locale === 'bn';
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isOpen]);

  // Sub-modal states
  const [showDeviceSessions, setShowDeviceSessions] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwdMsg, setPwdMsg] = useState('');

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [delPassword, setDelPassword] = useState('');
  const [delConfirm, setDelConfirm] = useState('');
  const [delMsg, setDelMsg] = useState('');

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [editName, setEditName] = useState('');
  const [editGoal, setEditGoal] = useState(120);

  const handleOpenProfile = () => {
    setEditName(user?.profile?.display_name || '');
    setEditGoal(user?.profile?.daily_goal_minutes || 120);
    setShowProfileModal(true);
    setIsOpen(false);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await updateUserProfile({
        display_name: editName,
        daily_goal_minutes: Number(editGoal),
      });
      setShowProfileModal(false);
    } catch (err) {
      alert(err.message || 'Error updating profile');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdMsg('');
    try {
      await authApi.changePassword({ oldPassword, newPassword });
      setPwdMsg('Password updated successfully!');
      setTimeout(() => {
        setShowPasswordModal(false);
        setOldPassword('');
        setNewPassword('');
        setPwdMsg('');
      }, 1500);
    } catch (err) {
      setPwdMsg(err.message || 'Password update failed.');
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setDelMsg('');
    try {
      await authApi.deleteAccount({ password: delPassword, confirmation: delConfirm });
      setShowDeleteModal(false);
      window.location.reload();
    } catch (err) {
      setDelMsg(err.message || 'Account deletion failed.');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="flex items-center gap-2">
        <button
          onClick={() => onOpenAuth('login')}
          className="px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-900/80 text-xs font-semibold text-slate-200 hover:border-cyan-400 hover:text-white transition"
        >
          লগইন
        </button>
        <button
          onClick={() => onOpenAuth('register')}
          className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-xs font-bold text-slate-950 shadow-md shadow-cyan-500/20 hover:brightness-110 transition"
        >
          অ্যাকাউন্ট খুলুন
        </button>
      </div>
    );
  }

  const initial = (user?.profile?.display_name || user?.email || 'U')[0].toUpperCase();

  return (
    <div ref={menuRef} className="relative inline-block text-left">
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        title={user?.profile?.display_name || user?.email}
        className="flex items-center gap-1.5 p-1 pr-2 rounded-full bg-slate-900/90 border border-slate-700/80 hover:border-cyan-400 transition hover:scale-105"
      >
        <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-cyan-500 to-blue-600 text-slate-950 font-black text-xs flex items-center justify-center shadow-sm">
          {initial}
        </div>
        <span className="text-[9px] text-slate-400">▼</span>
      </button>

      {/* Dropdown Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            className="absolute right-0 mt-2 w-64 rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl shadow-cyan-950/40 p-2 z-50 text-slate-200 backdrop-blur-md"
          >
            {/* User Info Header */}
            <div className="p-2 border-b border-slate-800">
              <div className="text-sm font-bold text-white truncate">
                {user?.profile?.display_name || (isBn ? 'শিক্ষার্থী' : 'Student')}
              </div>
              <div className="text-xs text-slate-400 truncate">{user?.email}</div>
              <div className="mt-1 text-[11px] text-cyan-400">
                {isBn
                  ? `দৈনিক লক্ষ্য: ${user?.profile?.daily_goal_minutes || 120} মিনিট`
                  : `Daily goal: ${user?.profile?.daily_goal_minutes || 120} min`}
              </div>
            </div>

            {/* Menu Items */}
            <div className="py-1 space-y-0.5 text-xs">
              <button
                onClick={handleOpenProfile}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-800 flex items-center gap-2.5 transition group"
              >
                <UserCog className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform" />
                <span>{isBn ? 'প্রোফাইল ও লক্ষ্য এডিট' : 'Edit Profile & Goal'}</span>
              </button>

              <button
                onClick={() => {
                  setIsOpen(false);
                  window.location.href = '/app/classes';
                }}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-800 flex items-center gap-2.5 transition group"
              >
                <School className="w-4 h-4 text-indigo-400 group-hover:scale-110 transition-transform" />
                <span>{isBn ? 'আমার ক্লাসরুম' : 'My Classrooms'}</span>
              </button>

              <button
                onClick={() => {
                  setIsOpen(false);
                  window.location.href = '/org';
                }}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-800 flex items-center gap-2.5 transition group"
              >
                <Building2 className="w-4 h-4 text-sky-400 group-hover:scale-110 transition-transform" />
                <span>{isBn ? 'শিক্ষাপ্রতিষ্ঠান পোর্টাল' : 'Institution Portal'}</span>
              </button>

              <button
                onClick={() => {
                  setIsOpen(false);
                  window.location.href = '/app/billing';
                }}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-800 flex items-center gap-2.5 transition group"
              >
                <CreditCard className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
                <span>{isBn ? 'বিলিং ও স্টাডি পাস' : 'Billing & Study Passes'}</span>
              </button>

              <button
                onClick={() => {
                  setIsOpen(false);
                  onOpenHistory();
                }}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-800 flex items-center gap-2.5 transition group"
              >
                <History className="w-4 h-4 text-violet-400 group-hover:scale-110 transition-transform" />
                <span>{isBn ? 'স্টাডি সেশন হিস্ট্রি' : 'Study Session History'}</span>
              </button>

              <button
                onClick={() => {
                  setIsOpen(false);
                  setShowDeviceSessions(true);
                }}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-800 flex items-center gap-2.5 transition group"
              >
                <MonitorSmartphone className="w-4 h-4 text-teal-400 group-hover:scale-110 transition-transform" />
                <span>{isBn ? 'সক্রিয় ডিভাইসসমূহ' : 'Active Devices'}</span>
              </button>

              <button
                onClick={() => {
                  setIsOpen(false);
                  setShowFeedbackModal(true);
                }}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-800 flex items-center gap-2.5 transition group"
              >
                <MessageSquare className="w-4 h-4 text-amber-400 group-hover:scale-110 transition-transform" />
                <span>{isBn ? 'ফিডব্যাক ও মতামত' : 'Send Feedback'}</span>
              </button>

              <button
                onClick={() => {
                  setIsOpen(false);
                  setShowPasswordModal(true);
                }}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-800 flex items-center gap-2.5 transition group"
              >
                <KeyRound className="w-4 h-4 text-slate-300 group-hover:scale-110 transition-transform" />
                <span>{isBn ? 'পাসওয়ার্ড পরিবর্তন' : 'Change Password'}</span>
              </button>

              <button
                onClick={() => {
                  setIsOpen(false);
                  setShowDeleteModal(true);
                }}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-red-950/40 text-red-400 flex items-center gap-2.5 transition group"
              >
                <AlertTriangle className="w-4 h-4 text-rose-400 group-hover:scale-110 transition-transform" />
                <span>{isBn ? 'অ্যাকাউন্ট ডিলিট' : 'Delete Account'}</span>
              </button>
            </div>

            {/* Logout */}
            <div className="pt-1 border-t border-slate-800">
              <button
                onClick={() => {
                  setIsOpen(false);
                  logout();
                }}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white text-xs font-semibold flex items-center gap-2.5 transition group"
              >
                <LogOut className="w-4 h-4 text-slate-400 group-hover:text-rose-400 transition-colors" />
                <span>{isBn ? 'লগআউট' : 'Sign Out'}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Profile Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-700 p-6 text-slate-100">
            <h3 className="text-base font-bold text-white mb-4">প্রোফাইল ও সেটিংস এডিট</h3>
            <form onSubmit={handleSaveProfile} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 mb-1">নাম (Display Name)</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="block text-slate-300 mb-1">দৈনিক পড়ার লক্ষ্য (মিনিট)</label>
                <input
                  type="number"
                  min="15"
                  max="720"
                  value={editGoal}
                  onChange={(e) => setEditGoal(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  className="flex-1 py-2 rounded-xl border border-slate-700 bg-slate-800 text-slate-300 font-semibold"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400"
                >
                  সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-700 p-6 text-slate-100">
            <h3 className="text-base font-bold text-white mb-2">পাসওয়ার্ড পরিবর্তন</h3>
            {pwdMsg && <div className="p-2 mb-3 text-xs text-cyan-300 bg-cyan-950/60 rounded">{pwdMsg}</div>}
            <form onSubmit={handleChangePassword} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 mb-1">বর্তমান পাসওয়ার্ড</label>
                <input
                  type="password"
                  required
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="block text-slate-300 mb-1">নতুন পাসওয়ার্ড</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  className="flex-1 py-2 rounded-xl border border-slate-700 bg-slate-800 text-slate-300 font-semibold"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400"
                >
                  আপডেট
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Account Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-red-500/40 p-6 text-slate-100">
            <h3 className="text-base font-bold text-red-400 mb-1">⚠️ অ্যাকাউন্ট ডিলিট নিশ্চিতকরণ</h3>
            <p className="text-xs text-slate-400 mb-3">
              অ্যাকাউন্ট ডিলিট করলে আপনার সকল স্টাডি হিস্ট্রি ও প্রোফাইল স্থায়ীভাবে মুছে যাবে। নিশ্চিত করতে "DELETE" লিখুন।
            </p>
            {delMsg && <div className="p-2 mb-3 text-xs text-red-300 bg-red-950/60 rounded">{delMsg}</div>}
            <form onSubmit={handleDeleteAccount} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 mb-1">পাসওয়ার্ড দিন</label>
                <input
                  type="password"
                  required
                  value={delPassword}
                  onChange={(e) => setDelPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-red-400"
                />
              </div>
              <div>
                <label className="block text-slate-300 mb-1">নিশ্চিতকরণ শব্দ (টাইপ করুন: DELETE)</label>
                <input
                  type="text"
                  required
                  placeholder="DELETE"
                  value={delConfirm}
                  onChange={(e) => setDelConfirm(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-red-400"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 py-2 rounded-xl border border-slate-700 bg-slate-800 text-slate-300 font-semibold"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={delConfirm !== 'DELETE'}
                  className="flex-1 py-2 rounded-xl bg-red-600 text-white font-bold hover:bg-red-500 disabled:opacity-50"
                >
                  স্থায়ীভাবে মুছুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Device Sessions Modal */}
      <DeviceSessionsModal
        isOpen={showDeviceSessions}
        onClose={() => setShowDeviceSessions(false)}
      />

      {/* Feedback Modal */}
      <FeedbackModal
        isOpen={showFeedbackModal}
        onClose={() => setShowFeedbackModal(false)}
      />
    </div>
  );
}
