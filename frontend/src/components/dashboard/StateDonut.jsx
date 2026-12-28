/**
 * FocusMate AI - StateDonut Component
 * Circular attention state breakdown (Focused, Reading, Distracted, Drowsy, Away).
 */
import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { STATE_COLORS } from '../../lib/analytics/timeline.js';
import { useI18n } from '../../i18n/I18nContext.jsx';

function formatDuration(seconds) {
  const m = Math.round(seconds / 60);
  const h = Math.floor(m / 60);
  const remM = m % 60;
  if (h > 0) return `${h}h ${remM}m`;
  return `${remM}m`;
}

function CustomTooltip({ active, payload, isBn }) {
  if (!active || !payload || payload.length === 0) return null;
  const data = payload[0].payload;

  return (
    <div className="cyber-glass rounded-xl p-2.5 border border-slate-700 bg-slate-900/95 text-xs">
      <div className="flex items-center gap-2 font-bold text-white mb-1">
        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: data.color }} />
        <span>{data.name}</span>
      </div>
      <div className="text-slate-300">
        {isBn ? 'সময়:' : 'Time:'} <strong className="text-white">{formatDuration(data.value)}</strong> ({data.percentage}%)
      </div>
    </div>
  );
}

export default function StateDonut({ stateSplit }) {
  const { locale } = useI18n();
  const isBn = locale === 'bn';
  if (!stateSplit) return null;

  const total =
    (stateSplit.focused || 0) +
    (stateSplit.reading || 0) +
    (stateSplit.distracted || 0) +
    (stateSplit.drowsy || 0) +
    (stateSplit.away || 0);

  if (total === 0) {
    return (
      <div className="w-full h-56 flex items-center justify-center text-xs text-slate-500 font-mono">
        {isBn ? 'কোনো স্টেট ডাটা নেই' : 'No state data'}
      </div>
    );
  }

  const rawData = [
    { name: isBn ? 'ফোকাস' : 'Focused', key: 'focused', value: stateSplit.focused || 0, color: STATE_COLORS.focused },
    { name: isBn ? 'রিডিং' : 'Reading', key: 'reading', value: stateSplit.reading || 0, color: STATE_COLORS.reading },
    { name: isBn ? 'অন্যমনস্ক' : 'Distracted', key: 'distracted', value: stateSplit.distracted || 0, color: STATE_COLORS.distracted },
    { name: isBn ? 'তন্দ্রাচ্ছন্ন' : 'Drowsy', key: 'drowsy', value: stateSplit.drowsy || 0, color: STATE_COLORS.drowsy },
    { name: isBn ? 'অনুপস্থিত' : 'Away', key: 'away', value: stateSplit.away || 0, color: STATE_COLORS.away },
  ].filter((d) => d.value > 0);

  const data = rawData.map((d) => ({
    ...d,
    percentage: Math.round((d.value / total) * 100),
  }));

  return (
    <div className="w-full flex flex-col items-center">
      <div className="relative w-48 h-48 flex items-center justify-center">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip content={<CustomTooltip isBn={isBn} />} />
            <Pie
              data={data}
              innerRadius={52}
              outerRadius={75}
              paddingAngle={3}
              dataKey="value"
              stroke="#0f172a"
              strokeWidth={2}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        {/* Center label */}
        <div className="absolute flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="text-[10px] font-mono uppercase text-slate-400">{isBn ? 'মোট সময়' : 'TOTAL'}</span>
          <span className="font-heading font-black text-sm md:text-base text-white">
            {formatDuration(total)}
          </span>
        </div>
      </div>

      {/* Legend list */}
      <div className="w-full grid grid-cols-2 gap-2 mt-4 text-xs font-mono">
        {data.map((d) => (
          <div key={d.key} className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-slate-950/40 border border-slate-800/80">
            <div className="flex items-center gap-1.5 truncate">
              <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: d.color }} />
              <span className="text-slate-300 truncate">{d.name.split(' ')[0]}</span>
            </div>
            <span className="text-slate-400 font-bold">{d.percentage}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
