import React from 'react';
import { motion } from 'framer-motion';

export default function DraftRecoveryPrompt({ draftData, onRecover, onDiscard }) {
  if (!draftData) return null;

  const totalSec = draftData.stateSeconds
    ? Math.round(Object.values(draftData.stateSeconds).reduce((a, b) => a + b, 0))
    : 0;
  const minutes = Math.floor(totalSec / 60);

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="w-full max-w-4xl mx-auto mb-4 p-4 rounded-2xl bg-amber-950/70 border border-amber-500/40 text-amber-100 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg shadow-amber-950/30 backdrop-blur-md"
    >
      <div className="flex items-center gap-3">
        <span className="text-2xl">💾</span>
        <div>
          <div className="text-sm font-bold text-amber-200">
            অসম্পূর্ণ স্টাডি সেশন খুঁজে পাওয়া গেছে!
          </div>
          <div className="text-xs text-amber-300/80">
            আগের বার ব্রাউজার বন্ধ হয়ে যাওয়ার আগের {minutes} মিনিটের সেশনটি রিকভার করবেন?
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
        <button
          onClick={onDiscard}
          className="px-3 py-1.5 rounded-xl border border-amber-600/50 bg-amber-950/50 text-xs font-medium text-amber-300 hover:bg-amber-900/60 transition"
        >
          বাতিল করুন (Discard)
        </button>
        <button
          onClick={onRecover}
          className="px-4 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold hover:bg-amber-300 shadow-md shadow-amber-500/20 transition"
        >
          রিকভার করুন (Recover)
        </button>
      </div>
    </motion.div>
  );
}
