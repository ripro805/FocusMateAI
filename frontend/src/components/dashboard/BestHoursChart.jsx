/**
 * FocusMate AI - BestHoursChart Component
 * 24-hour distribution displaying study volume and focus quality per hour.
 * Highlights the student's optimal cognitive focus window.
 */
import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  CartesianGrid,
} from 'recharts';
import { useI18n } from '../../i18n/I18nContext.jsx';

function formatHour(h) {
  if (h === 0) return '12A';
  if (h === 12) return '12P';
  return h > 12 ? `${h - 12}P` : `${h}A`;
}

function getScoreColor(score) {
  if (score === null || score === undefined) return '#334155'; // Grey for <10m
  if (score >= 80) return '#10b981'; // Emerald 500
  if (score >= 65) return '#06b6d4'; // Cyan 500
  if (score >= 50) return '#f59e0b'; // Amber 500
  return '#f43f5e'; // Rose 500
}

function CustomTooltip({ active, payload, isBn }) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;
  const ampm = d.hour >= 12 ? 'PM' : 'AM';
  const displayH = d.hour % 12 === 0 ? 12 : d.hour % 12;
  const hourLabel = `${displayH}:00 - ${displayH + 1}:00 ${ampm}`;

  return (
    <div className="cyber-glass rounded-xl p-3 border border-slate-700 bg-slate-900/95 text-xs space-y-1">
      <div className="font-bold text-white border-b border-slate-800 pb-1">{hourLabel}</div>
      <div className="text-slate-300">
        {isBn ? 'পড়ার সময়:' : 'Study time:'} <strong className="text-white">{d.studyMinutes} {isBn ? 'মিনিট' : 'min'}</strong>
      </div>
      <div className="text-slate-300">
        {isBn ? 'ফোকাস স্কোর:' : 'Focus score:'}{' '}
        <strong style={{ color: getScoreColor(d.focus_score) }}>
          {d.focus_score !== null ? `${d.focus_score}%` : (isBn ? 'ডাটা অপ্রতুল (<১০ মি.)' : 'Insufficient (<10m)')}
        </strong>
      </div>
    </div>
  );
}

export default function BestHoursChart({ hourlyData, bestHours = [] }) {
  const { locale } = useI18n();
  const isBn = locale === 'bn';
  const list = hourlyData || [];
  const topWindow = bestHours && bestHours.length > 0 ? bestHours[0] : null;

  const chartData = list.map((item) => ({
    ...item,
    studyMinutes: Math.round((item.study_seconds || 0) / 60),
  }));

  const formatWinHour = (h) => {
    const ampm = h >= 12 ? 'PM' : 'AM';
    const displayH = h % 12 === 0 ? 12 : h % 12;
    return `${displayH}:00 ${ampm}`;
  };

  return (
    <div className="w-full flex flex-col gap-3">
      {topWindow && (
        <div className="p-3 rounded-xl bg-gradient-to-r from-emerald-950/60 to-cyan-950/60 border border-emerald-500/30 flex items-center justify-between text-xs font-mono">
          <div className="flex items-center gap-2">
            <span className="text-emerald-400 text-sm">✨</span>
            <span className="text-slate-300">
              {isBn ? 'সর্বোচ্চ ফোকাস উইন্ডো:' : 'Peak focus window:'}{' '}
              <strong className="text-white">
                {formatWinHour(topWindow.start_hour)} – {formatWinHour(topWindow.end_hour)}
              </strong>
            </span>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold">
            {topWindow.focus_score}% {isBn ? 'স্কোর' : 'score'}
          </span>
        </div>
      )}

      <div className="w-full h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis
              dataKey="hour"
              tickFormatter={formatHour}
              stroke="#64748b"
              tick={{ fontSize: 9, fill: '#64748b' }}
              axisLine={{ stroke: '#334155' }}
              interval={1}
            />
            <YAxis
              stroke="#64748b"
              tick={{ fontSize: 9, fill: '#64748b' }}
              axisLine={{ stroke: '#334155' }}
              unit="m"
            />
            <Tooltip content={<CustomTooltip isBn={isBn} />} />
            <Bar dataKey="studyMinutes" radius={[3, 3, 0, 0]}>
              {chartData.map((entry, index) => (
                <Cell key={`hour-cell-${index}`} fill={getScoreColor(entry.focus_score)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
