/**
 * FocusMate AI - Weekly Plan Card Component
 * Renders a 7-day responsive academic study schedule with slots, goals, and intent tags.
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import FeedbackButtons from './FeedbackButtons.jsx';
import { importWeeklyPlanToSchedule } from '../../api/scheduling.js';
import { useT, useI18n } from '../../i18n/I18nContext.jsx';

export default function WeeklyPlanCard({ planReport, onApplyPomodoro }) {
  const t = useT();
  const { formatNumber } = useI18n();
  const [applied, setApplied] = useState(false);
  const [sentToSchedule, setSentToSchedule] = useState(null);
  const [sending, setSending] = useState(false);

  if (!planReport) return null;

  const output = planReport.output || planReport;
  const isFallback = planReport.source === 'fallback';
  const reportId = planReport.id;

  const days = output.days || [];
  const weeklyFocusMinutes = output.weekly_focus_minutes_target || 840;
  const targetScore = output.target_weighted_focus_score || 80.0;
  const rationale = output.strategy_rationale || '';
  const pitfalls = output.pitfalls_to_avoid || [];

  const handleApplyPomodoro = () => {
    // If output specifies a recommended block duration, apply it
    const blockDuration = output.recommended_block_minutes || 25;
    if (onApplyPomodoro) {
      onApplyPomodoro(blockDuration);
      setApplied(true);
      setTimeout(() => setApplied(false), 3000);
    }
  };

  return (
    <div className="p-6 rounded-2xl cyber-glass border border-cyan-500/25 bg-slate-900/70 text-slate-100 shadow-xl space-y-6">
      {/* Header & Source Badge */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">📅</span>
            <h3 className="font-heading text-lg font-bold text-white tracking-wide">
              {t('coach.plan_for_week', { week: planReport.period_key || 'চলতি' })}
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {t('coach.daily_focus_schedule')}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-mono font-medium border ${
              isFallback
                ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
            }`}
          >
            {isFallback ? t('coach.source_fallback') : t('coach.source_llm')}
          </span>
          {reportId && <FeedbackButtons reportId={reportId} />}
        </div>
      </div>

      {/* Targets Overview Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
          <span className="text-[11px] text-slate-400 block">{t('analytics.total_study_time')}</span>
          <span className="text-base font-heading font-bold text-cyan-400">
            {formatNumber(Math.round(weeklyFocusMinutes / 60))} {t('common.hours_short')}
          </span>
        </div>
        <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
          <span className="text-[11px] text-slate-400 block">{t('analytics.weighted_focus_score')}</span>
          <span className="text-base font-heading font-bold text-emerald-400">
            {formatNumber(Math.round(targetScore))}%
          </span>
        </div>
        <div className="col-span-2 sm:col-span-1 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-400 block">{t('pomodoro.focus_block')}</span>
            <span className="text-base font-heading font-bold text-purple-400">
              {formatNumber(output.recommended_block_minutes || 25)} {t('common.minutes_short')}
            </span>
          </div>
          <button
            onClick={handleApplyPomodoro}
            disabled={applied}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 transition-colors"
          >
            {applied ? t('coach.applied_to_pomodoro') : t('coach.apply_to_pomodoro')}
          </button>
        </div>
      </div>

      {/* 7-Day Schedule Grid */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {t('coach.daily_focus_schedule')}
          </h4>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={sending}
              onClick={async () => {
                setSending(true);
                try {
                  const res = await importWeeklyPlanToSchedule(reportId);
                  setSentToSchedule(`Added ${res.created_count} proposed blocks for review`);
                } catch {
                  setSentToSchedule('Open Schedule page to sync');
                } finally {
                  setSending(false);
                }
              }}
              className="px-3 py-1 rounded-lg text-[11px] font-semibold bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 transition"
            >
              {sending ? 'Sending...' : '📅 Review & Sync to Calendar'}
            </button>
            {sentToSchedule && (
              <Link to="/app/schedule" className="text-[11px] text-cyan-400 underline">
                {sentToSchedule} →
              </Link>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-3">
          {days.map((d, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl bg-slate-950/50 border border-slate-800/90 flex flex-col justify-between gap-2.5 hover:border-cyan-500/30 transition-colors"
            >
              <div className="flex items-center justify-between pb-1.5 border-b border-slate-800/60">
                <span className="font-heading text-xs font-bold text-cyan-300">
                  {d.day_name}
                </span>
                <span className="text-[11px] text-slate-400 font-mono">
                  {formatNumber(d.target_minutes)} {t('common.minutes_short')}
                </span>
              </div>

              <div className="space-y-1.5 text-xs">
                {(d.slots || []).map((slot, sIdx) => (
                  <div key={sIdx} className="p-1.5 rounded bg-slate-900/80 border border-slate-800 text-[11px]">
                    <div className="flex items-center justify-between text-slate-300 font-medium">
                      <span className="text-cyan-400 font-mono text-[10px]">{slot.window}</span>
                      <span className="text-slate-400 text-[10px]">{formatNumber(slot.minutes)}m</span>
                    </div>
                    <div className="text-slate-200 mt-0.5 truncate font-medium">
                      {slot.subject}
                    </div>
                    {slot.intent && (
                      <span className="inline-block mt-1 px-1.5 py-0.2 rounded text-[9px] bg-slate-800 text-slate-400">
                        {slot.intent}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Strategy Rationale & Pitfalls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
        {rationale && (
          <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800">
            <h5 className="text-xs font-semibold text-cyan-300 uppercase tracking-wider mb-1.5">
              💡 {t('coach.rationale')}
            </h5>
            <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
              {rationale}
            </p>
          </div>
        )}

        {pitfalls.length > 0 && (
          <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800">
            <h5 className="text-xs font-semibold text-rose-300 uppercase tracking-wider mb-1.5">
              ⚠️ {t('coach.pitfalls_to_avoid')}
            </h5>
            <ul className="space-y-1 text-xs text-slate-300">
              {pitfalls.map((p, pIdx) => (
                <li key={pIdx} className="flex items-start gap-1.5">
                  <span className="text-rose-400">•</span>
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
