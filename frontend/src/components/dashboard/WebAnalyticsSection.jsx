import React from 'react';
import { useT } from '../../i18n/I18nContext';
import { WebEmptyState } from '../extension/WebEmptyState';

function formatDuration(seconds) {
  if (!seconds || seconds <= 0) return '0m';
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

export function WebAnalyticsSection({ webData, onOpenSettings }) {
  const t = useT();

  if (!webData || (!webData.has_data && webData.web_sessions_count === 0)) {
    return (
      <section className="space-y-4">
        <h3 className="text-base font-semibold text-slate-100 flex items-center gap-2">
          <span>🌐</span> {t('web_analytics_title', 'Browser Companion Analytics')}
        </h3>
        <WebEmptyState onInstallClick={onOpenSettings} />
      </section>
    );
  }

  const {
    web_sessions_count = 0,
    total_study_seconds = 0,
    total_offtask_seconds = 0,
    total_mixed_seconds = 0,
    total_hidden_distraction_seconds = 0,
    offtask_share_pct = 0,
    hidden_distraction_share_pct = 0,
    tab_switches_per_hour = 0,
    clean_browser_sessions = 0,
    clean_browser_rate = 0,
  } = webData;

  const total = total_study_seconds + total_mixed_seconds + total_offtask_seconds || 1;
  const studyPct = Math.round((total_study_seconds / total) * 100);
  const mixedPct = Math.round((total_mixed_seconds / total) * 100);
  const offtaskPct = Math.round((total_offtask_seconds / total) * 100);

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-slate-100 flex items-center gap-2">
          <span>🌐</span> {t('web_analytics_title', 'Browser Companion Analytics')}
        </h3>
        <span className="text-xs text-slate-400">
          {web_sessions_count} {t('sessions_tracked', 'sessions with extension active')}
        </span>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4">
          <div className="text-xs text-slate-400">{t('clean_browser_rate', 'Clean Browser Rate')}</div>
          <div className="text-xl font-bold text-emerald-400 mt-1">{clean_browser_rate}%</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{clean_browser_sessions} of {web_sessions_count} sessions</div>
        </div>

        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4">
          <div className="text-xs text-slate-400">{t('web_offtask_time', 'Off-Task Web Time')}</div>
          <div className="text-xl font-bold text-rose-400 mt-1">{formatDuration(total_offtask_seconds)}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{offtask_share_pct}% of total study</div>
        </div>

        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4">
          <div className="text-xs text-slate-400">{t('hidden_distraction', 'Hidden Distraction')}</div>
          <div className="text-xl font-bold text-amber-400 mt-1">{formatDuration(total_hidden_distraction_seconds)}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{hidden_distraction_share_pct}% of total study</div>
        </div>

        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4">
          <div className="text-xs text-slate-400">{t('tab_switches_per_hour', 'Tab Switches / Hour')}</div>
          <div className="text-xl font-bold text-indigo-400 mt-1">{tab_switches_per_hour}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{t('rate_metric', 'Switching frequency')}</div>
        </div>
      </div>

      {/* Category Distribution Bar */}
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4">
        <div className="flex justify-between items-center mb-2 text-xs">
          <span className="font-medium text-slate-300">{t('category_time_split', 'Browsing Category Share')}</span>
          <div className="flex gap-4">
            <span className="flex items-center gap-1 text-slate-400"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> {t('study', 'Study')} ({studyPct}%)</span>
            <span className="flex items-center gap-1 text-slate-400"><span className="w-2 h-2 rounded-full bg-amber-500"></span> {t('mixed', 'Mixed')} ({mixedPct}%)</span>
            <span className="flex items-center gap-1 text-slate-400"><span className="w-2 h-2 rounded-full bg-rose-500"></span> {t('offtask', 'Off-Task')} ({offtaskPct}%)</span>
          </div>
        </div>
        <div className="w-full h-3 bg-slate-900 rounded-full overflow-hidden flex">
          <div style={{ width: `${studyPct}%` }} className="bg-emerald-500 h-full transition-all" />
          <div style={{ width: `${mixedPct}%` }} className="bg-amber-500 h-full transition-all" />
          <div style={{ width: `${offtaskPct}%` }} className="bg-rose-500 h-full transition-all" />
        </div>
      </div>
    </section>
  );
}
