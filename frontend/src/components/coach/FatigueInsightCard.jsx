/**
 * FocusMate AI - Fatigue Insight Card
 * Displays rule-based fatigue onset analysis and adaptive Pomodoro suggestions.
 */

import React, { useState } from 'react';
import { useT, useI18n } from '../../i18n/I18nContext.jsx';

export default function FatigueInsightCard({ predictions, onApplyPomodoro }) {
  const t = useT();
  const { formatNumber } = useI18n();
  const [applied, setApplied] = useState(false);

  if (!predictions) return null;

  const {
    fatigue_onset_minute,
    adaptive_pomodoro_minutes,
    has_enough_data,
    qualifying_sessions_count = 0,
  } = predictions;

  const handleApply = () => {
    if (onApplyPomodoro && adaptive_pomodoro_minutes) {
      onApplyPomodoro(adaptive_pomodoro_minutes);
      setApplied(true);
      setTimeout(() => setApplied(false), 3000);
    }
  };

  return (
    <div className="p-5 rounded-2xl cyber-glass border border-cyan-500/20 bg-slate-900/60 text-slate-100 flex flex-col justify-between gap-4">
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">⚡</span>
            <h4 className="font-heading text-sm font-semibold text-white tracking-wide">
              {t('coach.fatigue_onset_title')}
            </h4>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            Rule-based AI
          </span>
        </div>

        {has_enough_data && fatigue_onset_minute ? (
          <div className="space-y-3">
            <p className="text-xs text-slate-300 leading-relaxed">
              {t('coach.fatigue_onset_desc', { minute: formatNumber(Math.round(fatigue_onset_minute)) })}
            </p>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[11px] text-slate-400 block">
                  {t('coach.adaptive_pomo_title')}
                </span>
                <span className="text-lg font-heading font-bold text-cyan-400">
                  {formatNumber(adaptive_pomodoro_minutes || 25)} {t('common.minutes_short')}
                </span>
              </div>
              <button
                onClick={handleApply}
                disabled={applied}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 transition-colors"
              >
                {applied ? t('coach.applied_to_pomodoro') : t('live.apply_suggestion')}
              </button>
            </div>
          </div>
        ) : (
          <div className="text-xs text-slate-400 leading-relaxed space-y-1">
            <p>{t('coach.fatigue_onset_not_enough_data')}</p>
            <p className="text-[11px] text-cyan-400/80 font-mono">
              ({formatNumber(qualifying_sessions_count)} / {formatNumber(6)} {t('analytics.sessions_completed')})
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
