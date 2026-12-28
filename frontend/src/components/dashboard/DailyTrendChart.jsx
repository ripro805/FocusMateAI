/**
 * FocusMate AI - DailyTrendChart Component
 * Dual-axis visualization with study minutes (bars) and weighted focus score (line).
 */
import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useI18n } from '../../i18n/I18nContext.jsx';

function formatDateLabel(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length < 3) return dateStr;
  return `${parts[2]}/${parts[1]}`;
}

function CustomTooltip({ active, payload, label, isBn }) {
  if (!active || !payload || payload.length === 0) return null;

  const data = payload[0].payload;
  const mins = Math.round((data.study_seconds || 0) / 60);
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  const timeFormatted = hours > 0 ? `${hours}h ${remMins}m` : `${remMins}m`;

  return (
    <div className="cyber-glass rounded-xl p-3 border border-cyan-500/40 bg-slate-900/95 shadow-2xl text-xs space-y-1">
      <div className="font-mono font-bold text-white border-b border-slate-800 pb-1">
        {label}
      </div>
      <div className="flex items-center justify-between gap-4 text-slate-300">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-cyan-400" /> {isBn ? 'পড়ার সময়:' : 'Study time:'}
        </span>
        <strong className="text-white">{timeFormatted}</strong>
      </div>
      <div className="flex items-center justify-between gap-4 text-slate-300">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400" /> {isBn ? 'ফোকাস স্কোর:' : 'Focus score:'}
        </span>
        <strong className="text-emerald-400">
          {data.focus_score !== null ? `${data.focus_score}%` : 'N/A'}
        </strong>
      </div>
      {data.sessions_count > 0 && (
        <div className="text-[11px] text-slate-400 pt-0.5">
          {isBn ? `সেশন: ${data.sessions_count} টি` : `Sessions: ${data.sessions_count}`}
        </div>
      )}
    </div>
  );
}

export default function DailyTrendChart({ dailyData = [] }) {
  const { locale } = useI18n();
  const isBn = locale === 'bn';
  if (!dailyData || dailyData.length === 0) {
    return (
      <div className="w-full h-64 flex items-center justify-center text-xs text-slate-500 font-mono">
        {isBn ? 'কোনো দৈনিক ডাটা নেই' : 'No daily data'}
      </div>
    );
  }

  const chartData = dailyData.map((d) => ({
    ...d,
    studyMinutes: Math.round((d.study_seconds || 0) / 60),
    focusScore: d.focus_score,
  }));

  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="cyanBarGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.85} />
              <stop offset="100%" stopColor="#0284c7" stopOpacity={0.4} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={formatDateLabel}
            stroke="#64748b"
            tick={{ fontSize: 10, fill: '#64748b' }}
            axisLine={{ stroke: '#334155' }}
          />
          {/* Left Axis: Minutes */}
          <YAxis
            yAxisId="left"
            stroke="#64748b"
            tick={{ fontSize: 10, fill: '#64748b' }}
            axisLine={{ stroke: '#334155' }}
            unit="m"
          />
          {/* Right Axis: Score % */}
          <YAxis
            yAxisId="right"
            orientation="right"
            domain={[0, 100]}
            stroke="#64748b"
            tick={{ fontSize: 10, fill: '#64748b' }}
            axisLine={{ stroke: '#334155' }}
            unit="%"
          />
          <Tooltip content={<CustomTooltip isBn={isBn} />} />
          <Bar
            yAxisId="left"
            dataKey="studyMinutes"
            fill="url(#cyanBarGradient)"
            radius={[4, 4, 0, 0]}
            maxBarSize={32}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="focusScore"
            stroke="#10b981"
            strokeWidth={2.5}
            dot={{ r: 3, fill: '#10b981', stroke: '#064e3b', strokeWidth: 1 }}
            activeDot={{ r: 5, fill: '#34d399', stroke: '#fff', strokeWidth: 2 }}
            connectNulls
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
