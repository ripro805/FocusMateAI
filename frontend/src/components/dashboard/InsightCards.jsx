/**
 * FocusMate AI - InsightCards Component
 * Renders rule-based deterministic insights with severity styling and actionable recommendations.
 */
import React from 'react';
import { motion } from 'framer-motion';
import { renderInsight } from '../../i18n/insights.js';

export default function InsightCards({ insights = [], language = 'bn' }) {
  if (!insights || insights.length === 0) return null;

  const severityStyles = {
    positive: {
      border: 'border-emerald-500/30 bg-emerald-950/20',
      badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      icon: '✨',
      suggestionBg: 'bg-emerald-950/40 border-emerald-500/30 text-emerald-200',
    },
    warning: {
      border: 'border-rose-500/30 bg-rose-950/20',
      badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
      icon: '⚠️',
      suggestionBg: 'bg-rose-950/40 border-rose-500/30 text-rose-200',
    },
    info: {
      border: 'border-cyan-500/30 bg-cyan-950/20',
      badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
      icon: '💡',
      suggestionBg: 'bg-cyan-950/40 border-cyan-500/30 text-cyan-200',
    },
  };

  return (
    <div className="w-full space-y-3">
      {insights.map((rawInsight, idx) => {
        const item = renderInsight(rawInsight, language);
        const style = severityStyles[item.severity] || severityStyles.info;

        return (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            className={`p-4 rounded-2xl border cyber-glass ${style.border} flex flex-col justify-between gap-3 shadow-lg`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <span className="text-xl flex-shrink-0 mt-0.5">{style.icon}</span>
                <div>
                  <h4 className="text-sm font-bold text-white tracking-wide">
                    {item.title}
                  </h4>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>

              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border flex-shrink-0 ${style.badge}`}
              >
                {item.severity}
              </span>
            </div>

            {item.suggestion && (
              <div
                className={`p-2.5 rounded-xl border flex items-center gap-2 text-xs font-medium ${style.suggestionBg}`}
              >
                <span className="text-sm">🎯</span>
                <span>{item.suggestion}</span>
              </div>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
