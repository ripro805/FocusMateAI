/**
 * FocusMate AI - Empty State
 * Friendly illustration-free neon empty states with a clear CTA to start studying.
 */
import React from 'react';
import { motion } from 'framer-motion';

export default function EmptyState({
  title = 'পর্যাপ্ত ডাটা নেই (Not Enough Data Yet)',
  message = 'অর্থপূর্ণ গ্রাফ ও বিশ্লেষণ পেতে অন্তত ৩টি সেশন অথবা ৩০ মিনিট পড়াশোনা করুন।',
  onAction,
  actionLabel = 'পড়াশোনা শুরু করুন (Start Session)',
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full py-12 px-6 rounded-3xl cyber-glass border border-cyan-500/20 text-center flex flex-col items-center justify-center my-4"
    >
      <div className="w-16 h-16 rounded-2xl bg-cyan-950/60 border border-cyan-500/40 flex items-center justify-center text-3xl text-cyan-400 mb-4 shadow-[0_0_20px_rgba(34,211,238,0.25)]">
        ⚡
      </div>
      <h3 className="text-lg font-bold text-white mb-1.5 tracking-wide">{title}</h3>
      <p className="text-sm text-slate-400 max-w-md mx-auto mb-6 leading-relaxed">
        {message}
      </p>

      {onAction && (
        <button
          onClick={onAction}
          className="px-6 py-2.5 rounded-xl font-heading font-bold text-xs uppercase tracking-wider bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.4)] hover:shadow-[0_0_26px_rgba(52,211,153,0.6)] active:scale-[0.98] transition-all duration-300"
        >
          {actionLabel}
        </button>
      )}
    </motion.div>
  );
}
