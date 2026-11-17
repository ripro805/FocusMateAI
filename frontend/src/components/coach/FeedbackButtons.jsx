/**
 * FocusMate AI - Feedback Buttons
 * Lets students rate a coach report as helpful or unhelpful.
 */

import React, { useState } from 'react';
import { coachApi } from '../../api/coach.js';
import { useT } from '../../i18n/I18nContext.jsx';

export default function FeedbackButtons({ reportId }) {
  const t = useT();
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleFeedback = async (helpful) => {
    if (!reportId || submitted || loading) return;
    setLoading(true);
    try {
      await coachApi.submitFeedback(reportId, helpful);
      setSubmitted(true);
    } catch (e) {
      console.warn('Could not submit feedback:', e);
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="text-xs text-emerald-400 flex items-center gap-1 font-medium">
        <span>✓</span> {t('coach.thank_you_feedback')}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => handleFeedback(true)}
        disabled={loading}
        className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-emerald-400 border border-slate-700/60 transition-colors flex items-center gap-1"
        title={t('coach.feedback_helpful')}
      >
        <span>👍</span> {t('coach.feedback_helpful')}
      </button>
      <button
        onClick={() => handleFeedback(false)}
        disabled={loading}
        className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-rose-400 border border-slate-700/60 transition-colors flex items-center gap-1"
        title={t('coach.feedback_unhelpful')}
      >
        <span>👎</span> {t('coach.feedback_unhelpful')}
      </button>
    </div>
  );
}
