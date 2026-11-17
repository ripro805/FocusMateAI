/**
 * FocusMate AI - AskCoach Q&A Component
 * Character-limited (300 chars), crisis-hardened Q&A interface with plain text rendering.
 */

import React, { useState } from 'react';
import { coachApi } from '../../api/coach.js';
import CoachDisclaimer from './CoachDisclaimer.jsx';
import { useT, useI18n } from '../../i18n/I18nContext.jsx';

export default function AskCoach({ quotaRemaining = 20, quotaTotal = 20, onQuestionAsked }) {
  const t = useT();
  const { formatNumber } = useI18n();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState([]);

  const MAX_CHARS = 300;
  const charsLeft = MAX_CHARS - question.length;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || loading || trimmed.length > MAX_CHARS) return;

    setLoading(true);
    setError(null);
    try {
      const res = await coachApi.askCoach(trimmed);
      setHistory((prev) => [
        {
          id: Date.now(),
          question: trimmed,
          response: res,
          created_at: new Date(),
        },
        ...prev,
      ]);
      setQuestion('');
      if (onQuestionAsked) onQuestionAsked();
    } catch (err) {
      setError(err.message || t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Ask Input Card */}
      <div className="p-6 rounded-2xl cyber-glass border border-cyan-500/25 bg-slate-900/70 text-slate-100 shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xl">💬</span>
            <h3 className="font-heading text-sm font-bold text-white tracking-wide">
              {t('coach.tab_ask')}
            </h3>
          </div>
          <span className="text-xs font-mono text-cyan-400 bg-cyan-500/10 px-2.5 py-1 rounded-full border border-cyan-500/20">
            {t('coach.quota_daily', {
              remaining: formatNumber(quotaRemaining),
              total: formatNumber(quotaTotal),
            })}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="relative">
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value.slice(0, MAX_CHARS))}
              placeholder={t('coach.ask_placeholder')}
              rows={3}
              disabled={loading || quotaRemaining <= 0}
              className="w-full p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/40 resize-none transition-all disabled:opacity-50"
            />
            <div className="flex items-center justify-between mt-1 px-1 text-[11px] text-slate-400">
              <span className={charsLeft < 20 ? 'text-rose-400 font-medium' : ''}>
                {t('coach.chars_remaining', { count: formatNumber(charsLeft) })}
              </span>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-1">
            <CoachDisclaimer />
            <button
              type="submit"
              disabled={!question.trim() || loading || quotaRemaining <= 0}
              className="px-5 py-2.5 rounded-xl font-heading text-xs font-bold bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:brightness-110 shadow-lg shadow-cyan-500/25 disabled:opacity-50 transition-all shrink-0"
            >
              {loading ? t('common.loading') : t('coach.ask_button')}
            </button>
          </div>
        </form>
      </div>

      {/* Answer History */}
      {history.length > 0 && (
        <div className="space-y-4">
          {history.map((item) => {
            const isCrisis = item.response?.source === 'crisis_template';
            const isFallback = item.response?.source === 'fallback';
            const answerText = item.response?.output?.answer || '';

            return (
              <div
                key={item.id}
                className={`p-5 rounded-2xl cyber-glass border shadow-lg space-y-3 ${
                  isCrisis
                    ? 'border-rose-500/50 bg-rose-950/20'
                    : 'border-slate-800 bg-slate-900/60'
                }`}
              >
                {/* Question */}
                <div className="flex items-start gap-2 text-xs font-medium text-slate-300 pb-2 border-b border-slate-800/60">
                  <span className="text-cyan-400 font-mono">Q:</span>
                  <span>{item.question}</span>
                </div>

                {/* Source Badge */}
                <div className="flex items-center justify-between">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                      isCrisis
                        ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                        : isFallback
                        ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                        : 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
                    }`}
                  >
                    {isCrisis
                      ? t('coach.source_crisis')
                      : isFallback
                      ? t('coach.source_fallback')
                      : t('coach.source_llm')}
                  </span>
                </div>

                {/* Answer Text (Strictly safe plain text) */}
                <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
                  {answerText}
                </p>

                {/* Crisis Helpline Quick Dial Callout */}
                {isCrisis && (
                  <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/30 text-xs text-rose-200 space-y-2 mt-2">
                    <div className="font-semibold text-rose-300 flex items-center gap-1.5">
                      <span>❤️</span> কান পেতে রই হেল্পলাইন (Kaan Pete Roi)
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href="tel:+8801779554391"
                        className="px-3 py-1 rounded-lg bg-rose-600 text-white font-mono font-semibold text-xs hover:bg-rose-500 transition-colors inline-flex items-center gap-1"
                      >
                        📞 +8801779554391
                      </a>
                      <a
                        href="https://findahelpline.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1 rounded-lg bg-slate-800 text-slate-200 text-xs hover:bg-slate-700 transition-colors"
                      >
                        🌐 findahelpline.com
                      </a>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
