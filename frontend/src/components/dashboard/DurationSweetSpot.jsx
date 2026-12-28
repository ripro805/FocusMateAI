/**
 * FocusMate AI - DurationSweetSpot Component
 * Bar chart by session length bucket (<15m, 15-30m, 30-60m, 60-90m, >90m)
 * to find the student's optimal cognitive duration.
 */
import React from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, CartesianGrid } from 'recharts';
import { useI18n } from '../../i18n/I18nContext.jsx';

function CustomTooltip({ active, payload, isBn }) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;

  return (
    <div className="cyber-glass rounded-xl p-3 border border-slate-700 bg-slate-900/95 text-xs space-y-1">
      <div className="font-bold text-white border-b border-slate-800 pb-1">
        {isBn ? 'সেশনের দৈর্ঘ্য:' : 'Session length:'} {d.bucket}
      </div>
      <div className="text-slate-300">
        {isBn ? 'সেশন সংখ্যা:' : 'Sessions:'} <strong className="text-white">{d.sessions_count}</strong>
      </div>
      <div className="text-slate-300">
        {isBn ? 'গড় ফোকাস স্কোর:' : 'Avg focus score:'}{' '}
        <strong className="text-emerald-400">
          {d.avg_weighted_score !== null ? `${d.avg_weighted_score}%` : (isBn ? 'ডাটা নেই' : 'No data')}
        </strong>
      </div>
    </div>
  );
}

export default function DurationSweetSpot({ durationBuckets = [] }) {
  const { locale } = useI18n();
  const isBn = locale === 'bn';
  if (!durationBuckets || durationBuckets.length === 0) return null;

  // Find sweet spot (bucket with highest score with at least 1 session)
  const validBuckets = durationBuckets.filter((b) => b.sessions_count > 0 && b.avg_weighted_score !== null);
  let sweetSpotBucket = null;
  if (validBuckets.length > 0) {
    sweetSpotBucket = validBuckets.reduce((best, curr) =>
      curr.avg_weighted_score > best.avg_weighted_score ? curr : best
    );
  }

  return (
    <div className="w-full flex flex-col gap-3">
      {sweetSpotBucket && (
        <div className="p-2.5 rounded-xl bg-cyan-950/40 border border-cyan-500/30 flex items-center justify-between text-xs font-mono">
          <div className="flex items-center gap-1.5 text-slate-300">
            <span>🎯</span>
            <span>
              {isBn ? 'আপনার সুইট-স্পট:' : 'Your sweet spot:'}{' '}
              <strong className="text-cyan-300">{sweetSpotBucket.bucket}</strong>
            </span>
          </div>
          <span className="text-emerald-400 font-bold">
            {sweetSpotBucket.avg_weighted_score}% {isBn ? 'গড় ফোকাস' : 'avg focus'}
          </span>
        </div>
      )}

      <div className="w-full h-48">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={durationBuckets} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis
              dataKey="bucket"
              stroke="#64748b"
              tick={{ fontSize: 10, fill: '#64748b' }}
              axisLine={{ stroke: '#334155' }}
            />
            <YAxis
              domain={[0, 100]}
              stroke="#64748b"
              tick={{ fontSize: 10, fill: '#64748b' }}
              axisLine={{ stroke: '#334155' }}
              unit="%"
            />
            <Tooltip content={<CustomTooltip isBn={isBn} />} />
            <Bar dataKey="avg_weighted_score" radius={[4, 4, 0, 0]}>
              {durationBuckets.map((entry, index) => {
                const isSweet = sweetSpotBucket && sweetSpotBucket.bucket === entry.bucket;
                return (
                  <Cell
                    key={`bucket-cell-${index}`}
                    fill={isSweet ? '#10b981' : '#0284c7'}
                  />
                );
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
