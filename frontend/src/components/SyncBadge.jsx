import React from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext.jsx';
import { useSync } from '../context/SyncContext.jsx';

export default function SyncBadge({ onOpenAuth }) {
  const { isAuthenticated, guestCount } = useAuth();
  const { isSyncing, pendingCount, isOnline, triggerSync } = useSync();

  if (!isAuthenticated) {
    return (
      <button
        onClick={onOpenAuth}
        title="Running locally in Guest Mode. Click to sign in or sync."
        className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-950/40 border border-purple-500/30 text-purple-300 text-xs font-medium hover:border-purple-400 hover:bg-purple-900/50 transition backdrop-blur-sm"
      >
        <span className="w-2 h-2 rounded-full bg-purple-400"></span>
        <span>গেস্ট মোড</span>
        {guestCount > 0 && (
          <span className="px-1.5 py-0.2 rounded-full bg-purple-500/30 text-[10px] font-bold text-purple-200">
            {guestCount}
          </span>
        )}
      </button>
    );
  }

  if (!isOnline) {
    return (
      <div
        title="Network offline. Sessions will sync automatically when reconnected."
        className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-950/40 border border-amber-500/30 text-amber-300 text-xs font-medium backdrop-blur-sm"
      >
        <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
        <span>অফলাইন</span>
        {pendingCount > 0 && (
          <span className="px-1.5 py-0.2 rounded-full bg-amber-500/30 text-[10px] font-bold text-amber-200">
            {pendingCount}
          </span>
        )}
      </div>
    );
  }

  if (isSyncing) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-950/40 border border-cyan-500/40 text-cyan-300 text-xs font-medium backdrop-blur-sm">
        <motion.span
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
          className="inline-block w-2.5 h-2.5 border-2 border-cyan-400 border-t-transparent rounded-full"
        />
        <span>সিঙ্ক হচ্ছে...</span>
      </div>
    );
  }

  if (pendingCount > 0) {
    return (
      <button
        onClick={triggerSync}
        title="Pending sessions in local queue. Click to sync now."
        className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-950/40 border border-blue-500/40 text-blue-300 text-xs font-medium hover:border-blue-400 transition backdrop-blur-sm"
      >
        <span className="w-2 h-2 rounded-full bg-blue-400"></span>
        <span>{pendingCount} সেভ পেন্ডিং</span>
      </button>
    );
  }

  return (
    <button
      onClick={triggerSync}
      title="All study sessions safely synced to cloud. Click to recheck."
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs font-medium hover:border-emerald-400 transition backdrop-blur-sm"
    >
      <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400"></span>
      <span>ক্লাউড সিঙ্কড</span>
    </button>
  );
}
