import React from 'react';
import { useT } from '../../i18n/I18nContext';

function formatMinutes(seconds) {
  if (!seconds || seconds <= 0) return '0m';
  const m = Math.round(seconds / 60);
  return `${m}m`;
}

export function WebSummaryCard({ data }) {
  const t = useT();

  if (!data || !data.web_tracking_active_seconds) {
    return null;
  }

  const {
    web_tracking_active_seconds = 0,
    web_study_seconds = 0,
    web_mixed_seconds = 0,
    web_offtask_seconds = 0,
    web_hidden_distraction_seconds = 0,
    web_tab_switches = 0,
    web_nudges_shown = 0,
  } = data;

  const total = web_tracking_active_seconds || 1;
  const studyPct = Math.round((web_study_seconds / total) * 100);
  const mixedPct = Math.round((web_mixed_seconds / total) * 100);
  const offtaskPct = Math.round((web_offtask_seconds / total) * 100);

  return (
    <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {t('web_companion_summary', 'Web Activity Breakdown')}
        </h4>
        <span className="text-xs text-slate-500">
          {formatMinutes(web_tracking_active_seconds)} {t('tracked', 'tracked')}
        </span>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-2.5 bg-slate-700 rounded-full overflow-hidden flex mb-3">
        <div style={{ width: `${studyPct}%` }} className="bg-emerald-500 h-full" title={`Study: ${studyPct}%`} />
        <div style={{ width: `${mixedPct}%` }} className="bg-amber-500 h-full" title={`Mixed: ${mixedPct}%`} />
        <div style={{ width: `${offtaskPct}%` }} className="bg-rose-500 h-full" title={`Off-Task: ${offtaskPct}%`} />
      </div>

      {/* Grid of stats */}
      <div className="grid grid-cols-4 gap-2 text-center text-xs">
        <div className="bg-slate-900/40 rounded-lg p-2">
          <div className="text-emerald-400 font-bold">{formatMinutes(web_study_seconds)}</div>
          <div className="text-slate-400 text-[10px] mt-0.5">{t('study', 'Study')}</div>
        </div>
        <div className="bg-slate-900/40 rounded-lg p-2">
          <div className="text-amber-400 font-bold">{formatMinutes(web_mixed_seconds)}</div>
          <div className="text-slate-400 text-[10px] mt-0.5">{t('mixed', 'Mixed')}</div>
        </div>
        <div className="bg-slate-900/40 rounded-lg p-2">
          <div className="text-rose-400 font-bold">{formatMinutes(web_offtask_seconds)}</div>
          <div className="text-slate-400 text-[10px] mt-0.5">{t('offtask', 'Off-Task')}</div>
        </div>
        <div className="bg-slate-900/40 rounded-lg p-2">
          <div className="text-indigo-400 font-bold">{web_tab_switches}</div>
          <div className="text-slate-400 text-[10px] mt-0.5">{t('switches', 'Switches')}</div>
        </div>
      </div>

      {web_hidden_distraction_seconds > 0 && (
        <div className="mt-3 flex items-center gap-2 p-2 bg-rose-500/10 border border-rose-500/20 rounded-lg text-xs text-rose-300">
          <span className="font-semibold">{t('hidden_distraction_detected', 'Hidden Distraction:')}</span>
          <span>{formatMinutes(web_hidden_distraction_seconds)} {t('hidden_distraction_desc', 'reading posture while on off-task site')}</span>
        </div>
      )}
    </div>
  );
}
