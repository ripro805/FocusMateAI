/**
 * FocusMate AI - ChartCard Component
 * Cyber glass container with header, metric tooltip, loading skeletons, and error retry state.
 */
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function ChartCard({
  title,
  subtitle,
  infoTooltip,
  isLoading = false,
  error = null,
  onRetry = null,
  actionRight = null,
  children,
  className = '',
}) {
  const [showTooltip, setShowTooltip] = useState(false);

  return (
    <div
      className={`cyber-glass rounded-2xl border border-cyan-500/20 p-5 shadow-xl shadow-cyan-950/20 relative flex flex-col justify-between ${className}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-heading text-sm md:text-base font-bold text-white tracking-wide">
              {title}
            </h3>

            {infoTooltip && (
              <div className="relative">
                <button
                  type="button"
                  onMouseEnter={() => setShowTooltip(true)}
                  onMouseLeave={() => setShowTooltip(false)}
                  onClick={() => setShowTooltip((p) => !p)}
                  className="w-4 h-4 rounded-full bg-slate-800 border border-slate-700 hover:border-cyan-400 text-[10px] text-slate-400 hover:text-cyan-300 flex items-center justify-center transition"
                  aria-label="Metric information"
                >
                  ?
                </button>

                <AnimatePresence>
                  {showTooltip && (
                    <motion.div
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 5 }}
                      className="absolute left-0 bottom-full mb-2 z-50 w-64 p-3 rounded-xl bg-slate-900 border border-cyan-500/40 text-xs text-slate-300 shadow-2xl backdrop-blur-md pointer-events-none"
                    >
                      {infoTooltip}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>

          {subtitle && (
            <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>
          )}
        </div>

        {actionRight && <div className="flex-shrink-0">{actionRight}</div>}
      </div>

      {/* Content / Skeleton / Error */}
      <div className="flex-1 w-full min-h-[160px] flex flex-col justify-center">
        {isLoading ? (
          <div className="w-full h-full flex flex-col items-center justify-center gap-3 py-10">
            <div className="w-7 h-7 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs font-mono text-cyan-400/80 animate-pulse">
              অ্যানালিটিক্স লোড হচ্ছে...
            </span>
          </div>
        ) : error ? (
          <div className="text-center py-8 px-4">
            <p className="text-xs text-rose-400 mb-3">{error}</p>
            {onRetry && (
              <button
                onClick={onRetry}
                className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-200 hover:border-cyan-400 transition"
              >
                আবার চেষ্টা করুন (Retry)
              </button>
            )}
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}
