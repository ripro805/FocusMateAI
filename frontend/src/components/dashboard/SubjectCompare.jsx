/**
 * FocusMate AI - SubjectCompare Component
 * Horizontal progress bars comparing focus score, study time, and distractions across subjects.
 */
import React from 'react';
import { useI18n } from '../../i18n/I18nContext.jsx';

function formatDuration(seconds) {
  const m = Math.round(seconds / 60);
  const h = Math.floor(m / 60);
  const remM = m % 60;
  if (h > 0) return `${h}h ${remM}m`;
  return `${remM}m`;
}

export default function SubjectCompare({ subjects = [] }) {
  const { locale } = useI18n();
  const isBn = locale === 'bn';
  if (!subjects || subjects.length === 0) {
    return (
      <div className="w-full py-8 text-center text-xs text-slate-500 font-mono">
        {isBn ? 'কোনো বিষয়ের ডাটা নেই' : 'No subject data'}
      </div>
    );
  }

  const maxSeconds = Math.max(...subjects.map((s) => s.study_seconds || 0), 1);

  return (
    <div className="w-full space-y-3.5">
      {subjects.map((sub) => {
        const percentWidth = Math.max(8, Math.round(((sub.study_seconds || 0) / maxSeconds) * 100));

        return (
          <div key={sub.subject_id ?? 'no_sub'} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 truncate">
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: sub.color || '#94A3B8' }}
                />
                <span className="font-semibold text-white truncate max-w-[180px]">
                  {sub.name}
                </span>
                <span className="text-[11px] text-slate-400">
                  ({sub.sessions_count} {isBn ? 'সেশন' : 'sessions'})
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-slate-300 font-mono font-medium">
                  {formatDuration(sub.study_seconds)}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${
                    (sub.focus_score || 0) >= 80
                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                      : (sub.focus_score || 0) >= 60
                      ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/40'
                      : 'bg-rose-950 text-rose-300 border border-rose-500/40'
                  }`}
                >
                  {sub.focus_score !== null ? `${sub.focus_score}%` : 'N/A'}
                </span>
              </div>
            </div>

            {/* Progress bar */}
            <div className="w-full h-2 rounded-full bg-slate-800/80 overflow-hidden flex">
              <div
                style={{
                  width: `${percentWidth}%`,
                  backgroundColor: sub.color || '#38bdf8',
                }}
                className="h-full rounded-full transition-all duration-500"
              />
            </div>

            {/* Secondary metrics (drowsy & distracted share) */}
            <div className="flex items-center gap-4 text-[10px] font-mono text-slate-400 pl-4">
              <span>
                অন্যমনস্ক:{' '}
                <strong className="text-amber-400">{sub.distracted_share || 0}%</strong>
              </span>
              <span>
                ঘুমঘুম ভাব:{' '}
                <strong className="text-rose-400">{sub.drowsy_share || 0}%</strong>
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
