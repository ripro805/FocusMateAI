/**
 * FocusMate AI - KpiCard Component
 * Displays a core executive metric with animated number count-up, delta indicator, and trend context.
 */
import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useI18n } from '../../i18n/I18nContext.jsx';

export default function KpiCard({
  title,
  value,
  unit = '',
  formattedValue = null,
  icon = '⚡',
  delta = null, // { absolute, percent }
  isInverse = false, // true if lower is better (e.g. drowsiness/alerts)
  subtitle = null,
  glowColor = 'cyan', // 'cyan' | 'emerald' | 'violet' | 'amber'
}) {
  const { locale } = useI18n();
  const [displayNumber, setDisplayNumber] = useState(0);

  // Smooth number count-up animation
  useEffect(() => {
    if (typeof value !== 'number' || isNaN(value)) return;
    const durationMs = 600;
    const frameRate = 30;
    const totalFrames = Math.round((durationMs / 1000) * frameRate);
    let frame = 0;

    const interval = setInterval(() => {
      frame += 1;
      const progress = frame / totalFrames;
      const current = Math.round(value * progress * 10) / 10;
      setDisplayNumber(current);

      if (frame >= totalFrames) {
        clearInterval(interval);
        setDisplayNumber(value);
      }
    }, 1000 / frameRate);

    return () => clearInterval(interval);
  }, [value]);

  const glowStyles = {
    cyan: 'border-cyan-500/25 shadow-cyan-950/30 text-cyan-400',
    emerald: 'border-emerald-500/25 shadow-emerald-950/30 text-emerald-400',
    violet: 'border-violet-500/25 shadow-violet-950/30 text-violet-400',
    amber: 'border-amber-500/25 shadow-amber-950/30 text-amber-400',
  };

  // Determine delta color
  let deltaColor = 'text-slate-400 bg-slate-800/60 border-slate-700';
  let deltaArrow = '';

  if (delta && delta.absolute !== null && delta.absolute !== undefined) {
    const isPositive = delta.absolute > 0;
    const isZero = delta.absolute === 0;

    if (!isZero) {
      const isGood = isInverse ? !isPositive : isPositive;
      deltaColor = isGood
        ? 'text-emerald-300 bg-emerald-950/60 border-emerald-500/40'
        : 'text-rose-300 bg-rose-950/60 border-rose-500/40';
      deltaArrow = isPositive ? '▲' : '▼';
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`cyber-glass rounded-2xl p-4 md:p-5 border shadow-xl flex flex-col justify-between ${
        glowStyles[glowColor] || glowStyles.cyan
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
          {title}
        </span>
        <span className="text-lg">{icon}</span>
      </div>

      <div className="my-1">
        <div className="flex items-baseline gap-1.5">
          <span className="font-heading text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            {formattedValue !== null
              ? formattedValue
              : typeof value === 'number'
              ? displayNumber
              : value}
          </span>
          {unit && <span className="text-xs font-mono text-slate-400">{unit}</span>}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-slate-800/80">
        {delta && delta.absolute !== null && delta.percent !== null ? (
          <div
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${deltaColor}`}
          >
            <span>{deltaArrow}</span>
            <span>
              {delta.absolute > 0 ? `+${delta.absolute}` : delta.absolute} ({delta.percent > 0 ? `+${delta.percent}` : delta.percent}%)
            </span>
          </div>
        ) : (
          <span className="text-[10px] font-mono text-slate-500">
            {locale === 'bn' ? 'পূর্বের ডাটা নেই' : 'No prior data'}
          </span>
        )}

        {subtitle && (
          <span className="text-[11px] text-slate-400 font-mono truncate max-w-[140px]">
            {subtitle}
          </span>
        )}
      </div>
    </motion.div>
  );
}
