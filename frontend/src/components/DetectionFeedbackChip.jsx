import React, { useState } from 'react';
import { submitDetectionFeedback } from '../api/auth';
import { useI18n } from '../i18n/I18nContext';

export default function DetectionFeedbackChip({ alertInfo, metrics, sensitivity, readingMode }) {
  const { lang } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!alertInfo || alertInfo.level < 1 || submitted) {
    return null;
  }

  const isBn = lang === 'bn';

  const handleVote = async (verdict) => {
    try {
      await submitDetectionFeedback({
        alert_type: alertInfo.type || 'attention',
        alert_level: alertInfo.level || 1,
        verdict,
        sensitivity: sensitivity || 'medium',
        reading_mode: Boolean(readingMode),
        ear_value: metrics?.ear ? parseFloat(metrics.ear.toFixed(3)) : null,
        mar_value: metrics?.mar ? parseFloat(metrics.mar.toFixed(3)) : null,
        perclos_value: metrics?.perclos ? parseFloat(metrics.perclos.toFixed(3)) : null,
      });
      setSubmitted(true);
    } catch {
      setSubmitted(true);
    }
  };

  return (
    <div className="inline-flex flex-col items-center gap-1 mt-2 font-mono text-[11px]">
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          className="px-2.5 py-0.5 rounded-full bg-slate-900/80 hover:bg-slate-800 border border-slate-700/60 text-slate-400 hover:text-cyan-300 transition"
        >
          {isBn ? 'অ্যালার্টটি কি ভুল ছিল?' : 'Was this alert wrong?'}
        </button>
      ) : (
        <div className="flex items-center gap-1.5 p-1 rounded-lg bg-slate-950/90 border border-slate-700 shadow-lg">
          <button
            onClick={() => handleVote('false_alarm')}
            className="px-2 py-0.5 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 hover:text-white transition"
          >
            {isBn ? 'ভুল অ্যালার্ট' : 'False Alarm'}
          </button>
          <button
            onClick={() => handleVote('too_late')}
            className="px-2 py-0.5 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 hover:text-white transition"
          >
            {isBn ? 'অনেক দেরিতে' : 'Too Late'}
          </button>
          <button
            onClick={() => handleVote('correct')}
            className="px-2 py-0.5 rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 hover:text-white transition"
          >
            {isBn ? 'সঠিক ছিল' : 'Correct'}
          </button>
          <button
            onClick={() => setIsOpen(false)}
            className="px-1 text-slate-500 hover:text-slate-300"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
