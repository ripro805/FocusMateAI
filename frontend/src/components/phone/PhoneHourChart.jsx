import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';

export function PhoneHourChart({ hourlyData = [], approximate = false, lang = 'bn' }) {
  const t = {
    bn: {
      title: 'ঘণ্টাভিত্তিক ফোন ব্যবহার (২৪ ঘণ্টা)',
      approxBadge: 'আনুমানিক',
      minutesLabel: 'মিনিট',
      hourLabel: 'ঘণ্টা',
      empty: 'এই সময়ের জন্য কোনো তথ্য নেই',
    },
    en: {
      title: 'Hourly Phone Usage (24 Hours)',
      approxBadge: 'Approximate',
      minutesLabel: 'Minutes',
      hourLabel: 'Hour',
      empty: 'No hourly phone data available',
    },
  }[lang] || {};

  const chartData = (hourlyData || []).map((item) => ({
    hour: `${item.hour}:00`,
    phoneMinutes: Math.round(((item.phone_seconds || 0) / 60) * 10) / 10,
    sessions: item.sessions || 0,
  }));

  const hasData = chartData.some((d) => d.phoneMinutes > 0);

  if (!hasData) {
    return (
      <div className="rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-5 text-center">
        <h4 className="text-xs font-semibold text-slate-400">{t.title}</h4>
        <p className="text-xs text-slate-500 mt-2">{t.empty}</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold text-white font-mono flex items-center gap-2">
          <span>{t.title}</span>
          {approximate && (
            <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.5 rounded font-sans">
              {t.approxBadge}
            </span>
          )}
        </h4>
      </div>

      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <XAxis dataKey="hour" stroke="#64748b" fontSize={9} tickLine={false} interval={2} />
            <YAxis stroke="#64748b" fontSize={9} tickLine={false} unit="m" />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0f172a',
                border: '1px solid rgba(245, 158, 11, 0.3)',
                borderRadius: '8px',
                fontSize: '11px',
              }}
              formatter={(value) => [`${value} ${t.minutesLabel}`, 'Phone Time']}
              labelFormatter={(label) => `${t.hourLabel} ${label}`}
            />
            <Bar dataKey="phoneMinutes" fill="#f59e0b" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default PhoneHourChart;
