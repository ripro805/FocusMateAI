/**
 * FocusMate AI - Session Debrief Card
 * Post-session performance debrief generated on-demand for sessions >= 10 minutes.
 */

import React, { useState } from 'react';
import { coachApi } from '../../api/coach.js';
import FeedbackButtons from './FeedbackButtons.jsx';
import { useT, useI18n } from '../../i18n/I18nContext.jsx';

export default function DebriefCard({ sessionId, durationSeconds = 0, initialDebrief = null }) {
  const t = useT();
  const { formatNumber } = useI18n();
  const [debrief, setDebrief] = useState(initialDebrief);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const isEligible = durationSeconds >= 600; // >= 10 minutes

  const handleGenerate = async () => {
    if (!sessionId || !isEligible || loading) return;
    setLoading(true);
    setError(null);
    try {
      const report = await coachApi.getSessionDebrief(sessionId);
      setDebrief(report);
    } catch (err) {
      setError(err.message || t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  if (!isEligible) {
    return (
      <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-800 text-xs text-slate-400">
        <span className="text-slate-500 mr-1.5">ℹ️</span>
        {t('coach.debrief_not_available')}
      </div>
    );
  }

  if (!debrief) {
    return (
      <div className="p-5 rounded-2xl cyber-glass border border-cyan-500/20 bg-slate-900/60 text-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">🎯</span>
            <h4 className="font-heading text-sm font-bold text-white">
              {t('coach.debrief_title')}
            </h4>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            ব্যক্তিগতকৃত সেশন বিশ্লেষণ ও পরবর্তী পড়ার দিকনির্দেশনা দেখুন
          </p>
        </div>

        <button
          onClick={handleGenerate}
          disabled={loading}
          className="px-4 py-2 rounded-xl font-heading text-xs font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:brightness-110 shadow-md shadow-cyan-500/20 disabled:opacity-50 transition-all shrink-0"
        >
          {loading ? t('coach.generating_debrief') : t('coach.generate_debrief')}
        </button>
      </div>
    );
  }

  const output = debrief.output || debrief;
  const isFallback = debrief.source === 'fallback';
  const reportId = debrief.id;

  return (
    <div className="p-6 rounded-2xl cyber-glass border border-cyan-500/30 bg-slate-900/80 text-slate-100 shadow-xl space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span className="text-xl">🎯</span>
          <h4 className="font-heading text-sm font-bold text-white">
            {t('coach.debrief_title')}
          </h4>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono border ${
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

      {/* Summary Headline */}
      {output.headline && (
        <p className="text-sm font-medium text-cyan-300 leading-relaxed">
          {output.headline}
        </p>
      )}

      {/* Strengths & Observations */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        {output.strengths?.length > 0 && (
          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
            <span className="font-semibold text-emerald-400 block mb-1.5">
              🌟 ইতিবাচক দিকসমূহ:
            </span>
            <ul className="space-y-1 text-slate-300">
              {output.strengths.map((s, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="text-emerald-400">•</span>
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {output.fatigue_observation && (
          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
            <span className="font-semibold text-amber-400 block mb-1.5">
              ⚡ ক্লান্তির পরিলক্ষণ:
            </span>
            <p className="text-slate-300 leading-relaxed">
              {output.fatigue_observation}
            </p>
          </div>
        )}
      </div>

      {/* Actionable Advice */}
      {output.actionable_advice && (
        <div className="p-3.5 rounded-xl bg-cyan-950/20 border border-cyan-500/20 text-xs">
          <span className="font-semibold text-cyan-300 block mb-1">
            💡 পরবর্তী সেশনের জন্য পরামর্শ:
          </span>
          <p className="text-slate-200 leading-relaxed">
            {output.actionable_advice}
          </p>
        </div>
      )}
    </div>
  );
}
