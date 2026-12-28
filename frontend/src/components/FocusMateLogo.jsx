import React from 'react';
import { motion } from 'framer-motion';

const SIZE_MAP = {
  sm: { box: 'w-8 h-8 rounded-lg', svg: 'w-5 h-5', title: 'text-base', sub: 'text-[10px]' },
  md: { box: 'w-10 h-10 rounded-xl', svg: 'w-6 h-6', title: 'text-lg', sub: 'text-[11px]' },
  lg: { box: 'w-16 h-16 rounded-2xl', svg: 'w-10 h-10', title: 'text-3xl', sub: 'text-xs' },
  xl: { box: 'w-24 h-24 rounded-3xl', svg: 'w-14 h-14', title: 'text-4xl sm:text-5xl', sub: 'text-sm' },
};

export function FocusMateLogo({
  size = 'md',
  showWordmark = true,
  subtitle = '',
  layoutId,
  animated = false,
  className = '',
}) {
  const cfg = SIZE_MAP[size] || SIZE_MAP.md;

  const Wrapper = layoutId ? motion.div : 'div';
  const wrapperProps = layoutId
    ? { layoutId, transition: { type: 'spring', stiffness: 260, damping: 24 } }
    : {};

  return (
    <Wrapper {...wrapperProps} className={`inline-flex items-center gap-3 select-none ${className}`}>
      <motion.div
        initial={animated ? { scale: 0.65, opacity: 0, rotate: -12 } : false}
        animate={animated ? { scale: 1, opacity: 1, rotate: 0 } : undefined}
        transition={{ duration: 0.55, ease: 'easeOut' }}
        className={`${cfg.box} bg-gradient-to-tr from-cyan-500/20 via-sky-500/15 to-indigo-500/25 border border-cyan-400/50 shadow-[0_0_20px_rgba(34,211,238,0.28)] flex items-center justify-center shrink-0`}
      >
        <svg viewBox="0 0 64 64" fill="none" className={cfg.svg} aria-hidden="true">
          <defs>
            <linearGradient id="fm-logo-ring" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="55%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#818cf8" />
            </linearGradient>
          </defs>
          <path
            d="M12 32C17 22.5 24 18 32 18C40 18 47 22.5 52 32C47 41.5 40 46 32 46C24 46 17 41.5 12 32Z"
            stroke="url(#fm-logo-ring)"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="32" r="8" fill="#22d3ee" fillOpacity="0.2" stroke="#22d3ee" strokeWidth="2.6" />
          <circle cx="32" cy="32" r="3.4" fill="#22d3ee" />
          <path d="M48 11L49.5 15L53.5 16.5L49.5 18L48 22L46.5 18L42.5 16.5L46.5 15L48 11Z" fill="#34d399" />
        </svg>
      </motion.div>

      {showWordmark && (
        <div className="leading-tight">
          <span
            className={`font-heading font-extrabold tracking-wide bg-gradient-to-r from-cyan-300 via-sky-200 to-indigo-300 bg-clip-text text-transparent block ${cfg.title}`}
          >
            FocusMate AI
          </span>
          {subtitle && <span className={`${cfg.sub} text-slate-400 block mt-0.5`}>{subtitle}</span>}
        </div>
      )}
    </Wrapper>
  );
}

export default FocusMateLogo;
