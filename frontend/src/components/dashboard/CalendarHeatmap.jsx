/**
 * FocusMate AI - CalendarHeatmap Component
 * 26-week (182 days) GitHub-style study activity calendar with 5 quantile levels and goal-hit indicators.
 */
import React, { useState } from 'react';
import { useI18n } from '../../i18n/I18nContext.jsx';

const LEVEL_COLORS = [
  '#1e293b', // Level 0: No study (slate 800)
  '#0e7490', // Level 1: Low quantile (cyan 700)
  '#06b6d4', // Level 2: Mid-low quantile (cyan 500)
  '#059669', // Level 3: Mid-high quantile (emerald 600)
  '#10b981', // Level 4: Top quantile (emerald 500)
];

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function CalendarHeatmap({ heatmapData }) {
  const { locale } = useI18n();
  const isBn = locale === 'bn';
  const [hoveredDay, setHoveredDay] = useState(null);

  const days = heatmapData?.days || [];
  if (days.length === 0) {
    return (
      <div className="w-full h-32 flex items-center justify-center text-xs text-slate-500 font-mono">
        {isBn ? 'কোনো ক্যালেন্ডার ডাটা নেই' : 'No heatmap data'}
      </div>
    );
  }

  const cellSize = 13;
  const gap = 3;
  const topMargin = 20;
  const leftMargin = 30;

  // Organize days into 26 weeks (columns)
  // First day's weekday determines alignment
  const firstDay = new Date(days[0].date);
  const firstWeekday = (firstDay.getUTCDay() + 6) % 7; // Mon=0..Sun=6

  const totalCols = Math.ceil((days.length + firstWeekday) / 7);
  const width = leftMargin + totalCols * (cellSize + gap);
  const height = topMargin + 7 * (cellSize + gap);

  // Determine month labels
  const monthLabels = [];
  let lastMonth = -1;

  days.forEach((dayObj, idx) => {
    const slotIdx = idx + firstWeekday;
    const col = Math.floor(slotIdx / 7);
    const row = slotIdx % 7;

    const d = new Date(dayObj.date);
    const m = d.getUTCMonth();
    if (m !== lastMonth && row === 0) {
      monthLabels.push({
        col,
        label: MONTH_NAMES[m],
      });
      lastMonth = m;
    }
  });

  return (
    <div className="w-full flex flex-col gap-2">
      <div className="overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-800">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[650px] h-auto font-mono text-[9px]"
        >
          {/* Month Labels */}
          {monthLabels.map((ml, idx) => (
            <text
              key={idx}
              x={leftMargin + ml.col * (cellSize + gap)}
              y={topMargin - 6}
              fill="#64748b"
              className="select-none"
            >
              {ml.label}
            </text>
          ))}

          {/* Weekday indicators (Mon, Wed, Fri) */}
          <text x={leftMargin - 6} y={topMargin + 0 * (cellSize + gap) + cellSize - 2} textAnchor="end" fill="#64748b">
            M
          </text>
          <text x={leftMargin - 6} y={topMargin + 2 * (cellSize + gap) + cellSize - 2} textAnchor="end" fill="#64748b">
            W
          </text>
          <text x={leftMargin - 6} y={topMargin + 4 * (cellSize + gap) + cellSize - 2} textAnchor="end" fill="#64748b">
            F
          </text>

          {/* Grid Cells */}
          {days.map((dayObj, idx) => {
            const slotIdx = idx + firstWeekday;
            const col = Math.floor(slotIdx / 7);
            const row = slotIdx % 7;

            const x = leftMargin + col * (cellSize + gap);
            const y = topMargin + row * (cellSize + gap);
            const color = LEVEL_COLORS[dayObj.level] || LEVEL_COLORS[0];

            return (
              <g key={dayObj.date}>
                <rect
                  x={x}
                  y={y}
                  width={cellSize}
                  height={cellSize}
                  rx={2.5}
                  fill={color}
                  stroke={dayObj.goal_hit ? '#fbbf24' : 'none'}
                  strokeWidth={dayObj.goal_hit ? 1.5 : 0}
                  className="cursor-pointer transition-all duration-150 hover:stroke-cyan-300 hover:stroke-2"
                  onMouseEnter={() => setHoveredDay(dayObj)}
                  onMouseLeave={() => setHoveredDay(null)}
                  tabIndex={0}
                  aria-label={`${dayObj.date}: ${Math.round(dayObj.study_seconds / 60)} minutes, Level ${dayObj.level}${
                    dayObj.goal_hit ? ', Goal Hit' : ''
                  }`}
                />
                {dayObj.goal_hit && (
                  <circle
                    cx={x + cellSize / 2}
                    cy={y + cellSize / 2}
                    r={2}
                    fill="#fbbf24"
                    className="pointer-events-none"
                  />
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Floating Hover Context */}
      {hoveredDay && (
        <div className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono text-slate-200 flex items-center justify-between gap-4">
          <div>
            <strong>{hoveredDay.date}</strong>
          </div>
          <div className="flex items-center gap-3">
            <span>{isBn ? 'পড়ার সময়:' : 'Study time:'} {Math.round(hoveredDay.study_seconds / 60)} {isBn ? 'মিনিট' : 'min'}</span>
            {hoveredDay.goal_hit && (
              <span className="text-amber-400 font-bold flex items-center gap-1">
                <span>🎯</span> {isBn ? 'লক্ষ্য পূরণ' : 'Goal Hit'}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Footer Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono text-slate-400 pt-1 border-t border-slate-800/80">
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 text-amber-300">
            <span className="w-2.5 h-2.5 rounded-sm border border-amber-400 flex items-center justify-center">
              <span className="w-1 h-1 rounded-full bg-amber-400" />
            </span>
            <span>{isBn ? 'দৈনিক লক্ষ্য পূরণ' : 'Daily Goal Hit'}</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span>{isBn ? 'কম' : 'Less'}</span>
          {LEVEL_COLORS.map((c, i) => (
            <span key={i} className="w-3 h-3 rounded-sm" style={{ backgroundColor: c }} />
          ))}
          <span>{isBn ? 'বেশি' : 'More'}</span>
        </div>
      </div>
    </div>
  );
}
