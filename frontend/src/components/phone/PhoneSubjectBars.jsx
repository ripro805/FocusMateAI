import React from 'react';

export function PhoneSubjectBars({ subjectsData = [], lang = 'bn' }) {
  const t = {
    bn: {
      title: 'বিষয়ভিত্তিক ফোন ব্যবহারের হার',
      empty: 'বিষয়ভিত্তিক কোনো তথ্য নেই',
      rate: 'বিঘ্ন হার',
    },
    en: {
      title: 'Phone Rate by Subject',
      empty: 'No per-subject data available',
      rate: 'Rate',
    },
  }[lang] || {};

  if (!subjectsData || subjectsData.length === 0) {
    return null;
  }

  const topSubjects = subjectsData.slice(0, 6);

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-5 space-y-3">
      <h4 className="text-xs font-bold text-white font-mono">{t.title}</h4>
      <div className="space-y-2.5 pt-1">
        {topSubjects.map((s) => {
          const rate = Math.min(100, Math.max(0, s.phone_rate_pct || 0));
          return (
            <div key={s.subject_id} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300 font-medium truncate max-w-[200px]">
                  {s.subject_name || 'General'}
                </span>
                <span className="text-amber-400 font-mono text-[11px]">{rate.toFixed(1)}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full transition-all duration-500"
                  style={{ width: `${rate}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default PhoneSubjectBars;
