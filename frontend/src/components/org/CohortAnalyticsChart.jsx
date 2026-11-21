import React from 'react';
import { useT } from '../../i18n/I18nContext';

export default function CohortAnalyticsChart({ cohortData }) {
  const { t } = useT();

  if (!cohortData) {
    return (
      <div className="p-8 text-center text-slate-400 bg-slate-900/60 rounded-2xl border border-slate-800">
        Loading weekly cohort analytics...
      </div>
    );
  }

  const {
    k_anonymity_satisfied,
    student_count,
    suppression_notice,
    total_study_seconds,
    avg_focus_score,
    daily_trends,
    distribution,
  } = cohortData;

  const totalHours = Math.round((total_study_seconds || 0) / 3600);

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 text-white space-y-6">
      {/* Header Metric Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 bg-slate-800/60 rounded-xl border border-slate-700/60">
          <div className="text-xs text-slate-400 uppercase font-semibold">Active Students</div>
          <div className="text-2xl font-bold text-white mt-1">{student_count}</div>
          <div className="text-xs text-slate-400 mt-1">Contributing this week</div>
        </div>

        <div className="p-4 bg-slate-800/60 rounded-xl border border-slate-700/60">
          <div className="text-xs text-slate-400 uppercase font-semibold">Cohort Study Hours</div>
          <div className="text-2xl font-bold text-indigo-400 mt-1">{totalHours} hrs</div>
          <div className="text-xs text-slate-400 mt-1">{total_study_seconds} total seconds</div>
        </div>

        <div className="p-4 bg-slate-800/60 rounded-xl border border-slate-700/60">
          <div className="text-xs text-slate-400 uppercase font-semibold">Class Avg Focus Score</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">{avg_focus_score}%</div>
          <div className="text-xs text-slate-400 mt-1">Real-time eye & posture metrics</div>
        </div>
      </div>

      {/* K-Anonymity Suppression Alert or Graph */}
      {!k_anonymity_satisfied ? (
        <div className="p-5 bg-amber-950/40 border border-amber-600/40 rounded-xl text-amber-200 text-sm flex items-start gap-3">
          <span className="text-xl">🔒</span>
          <div>
            <div className="font-semibold text-amber-100">K-Anonymity Privacy Suppression Active</div>
            <p className="text-xs text-amber-300/90 mt-1">
              {suppression_notice ||
                'Fewer than 5 students studied this week. Detailed distribution graphs are withheld to ensure individual study habits cannot be de-anonymized.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h4 className="text-sm font-semibold text-slate-300">Daily Study Activity (Cohort)</h4>
            <span className="text-xs bg-emerald-950 text-emerald-300 border border-emerald-800 px-2.5 py-0.5 rounded-full">
              K-Anonymity Protected (K ≥ 5)
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {daily_trends?.map((d) => {
              const hours = Math.round(d.total_study_seconds / 3600);
              return (
                <div
                  key={d.date}
                  className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/60 text-center"
                >
                  <div className="text-xs font-semibold text-slate-400">{d.day_name}</div>
                  <div className="text-base font-bold text-white mt-1">{hours}h</div>
                  <div className="text-[10px] text-slate-400">{d.active_students} students</div>
                  <div className="text-[10px] text-emerald-400 font-mono mt-1">{d.avg_focus_score}%</div>
                </div>
              );
            })}
          </div>

          {distribution && (
            <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-700/40 mt-4">
              <div className="text-xs text-slate-400 uppercase font-semibold mb-2">Focus Distribution</div>
              <div className="h-3 w-full bg-slate-700 rounded-full flex overflow-hidden">
                <div style={{ width: `${distribution.high_focus_pct}%` }} className="bg-emerald-500" title="High Focus" />
                <div style={{ width: `${distribution.medium_focus_pct}%` }} className="bg-indigo-500" title="Medium Focus" />
                <div style={{ width: `${distribution.low_focus_pct}%` }} className="bg-amber-500" title="Low Focus" />
              </div>
              <div className="flex justify-between text-xs text-slate-400 mt-2">
                <span>High: {distribution.high_focus_pct}%</span>
                <span>Medium: {distribution.medium_focus_pct}%</span>
                <span>Low: {distribution.low_focus_pct}%</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
