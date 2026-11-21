import React from 'react';
import { useT } from '../../i18n/I18nContext';

export function WebStatusChip({ category = 'neutral', isTracking = false, onAllowCurrentSite }) {
  const t = useT();

  if (!isTracking) return null;

  const config = {
    study: {
      label: t('web_category_study', 'Study Site'),
      bg: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
      dot: 'bg-emerald-400 shadow-emerald-500/50',
    },
    mixed: {
      label: t('web_category_mixed', 'Mixed Site'),
      bg: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
      dot: 'bg-amber-400 shadow-amber-500/50',
    },
    offtask: {
      label: t('web_category_offtask', 'Off-Task Site'),
      bg: 'bg-rose-500/10 border-rose-500/30 text-rose-400',
      dot: 'bg-rose-400 shadow-rose-500/50',
    },
    neutral: {
      label: t('web_category_neutral', 'Neutral'),
      bg: 'bg-slate-500/10 border-slate-500/30 text-slate-400',
      dot: 'bg-slate-400',
    },
  }[category] || {
    label: t('web_category_neutral', 'Neutral'),
    bg: 'bg-slate-500/10 border-slate-500/30 text-slate-400',
    dot: 'bg-slate-400',
  };

  return (
    <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium backdrop-blur-sm ${config.bg}`}>
      <span className={`w-1.5 h-1.5 rounded-full shadow-sm ${config.dot}`} />
      <span>{config.label}</span>
      {category === 'offtask' && onAllowCurrentSite && (
        <button
          onClick={onAllowCurrentSite}
          className="ml-1 text-[10px] underline hover:text-white transition-colors"
          title={t('allow_for_session', 'Allow for this session')}
        >
          {t('allow', 'Allow')}
        </button>
      )}
    </div>
  );
}
