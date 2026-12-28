/**
 * FocusMate AI - WeekdayHourHeatmap Component
 * Custom SVG 7x24 matrix visualizing study focus across day of week and hour of day.
 */
import React, { useState } from 'react';
import { useI18n } from '../../i18n/I18nContext.jsx';

const WEEKDAYS = ['সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি', 'রবি'];
const WEEKDAYS_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function getHeatmapColor(score, studySecs) {
  if (!studySecs || studySecs < 600) {
    return '#1e293b'; // Slate 800 (no data or <10m)
  }
  if (score >= 85) return '#10b981'; // Emerald 500
  if (score >= 70) return '#06b6d4'; // Cyan 500
  if (score >= 50) return '#f59e0b'; // Amber 500
  return '#f43f5e'; // Rose 500
}

export default function WeekdayHourHeatmap({ matrix = [] }) {
  const { locale } = useI18n();
  const isBn = locale === 'bn';
  const [hoveredCell, setHoveredCell] = useState(null);

  // Map 7x24 data
  const grid = {};
  for (const item of matrix) {
    grid[`${item.weekday}-${item.hour}`] = item;
  }

  const cellSize = 16;
  const gap = 3;
  const leftMargin = 38;
  const topMargin = 22;

  const width = leftMargin + 24 * (cellSize + gap);
  const height = topMargin + 7 * (cellSize + gap);

  return (
    <div className="w-full flex flex-col gap-2">
      <div className="overflow-x-auto pb-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[500px] h-auto font-mono text-[9px]"
        >
          {/* Hour labels (0, 3, 6, 9, 12, 15, 18, 21) */}
          {[0, 3, 6, 9, 12, 15, 18, 21].map((h) => {
            const x = leftMargin + h * (cellSize + gap) + cellSize / 2;
            const ampm = h >= 12 ? 'P' : 'A';
            const displayH = h % 12 === 0 ? 12 : h % 12;
            return (
              <text
                key={h}
                x={x}
                y={topMargin - 6}
                textAnchor="middle"
                fill="#64748b"
                className="select-none"
              >
                {displayH}{ampm}
              </text>
            );
          })}

          {/* Weekday rows */}
          {WEEKDAYS.map((dayName, w) => {
            const y = topMargin + w * (cellSize + gap);

            return (
              <g key={w}>
                {/* Weekday Label */}
                <text
                  x={leftMargin - 8}
                  y={y + cellSize / 2 + 3}
                  textAnchor="end"
                  fill="#94a3b8"
                  className="select-none font-sans font-medium text-[10px]"
                >
                  {dayName}
                </text>

                {/* 24 Hour cells */}
                {Array.from({ length: 24 }, (_, h) => {
                  const cell = grid[`${w}-${h}`] || {
                    weekday: w,
                    hour: h,
                    study_seconds: 0,
                    focus_score: null,
                  };

                  const x = leftMargin + h * (cellSize + gap);
                  const color = getHeatmapColor(cell.focus_score, cell.study_seconds);
                  const hasData = cell.study_seconds >= 600;

                  return (
                    <rect
                      key={h}
                      x={x}
                      y={y}
                      width={cellSize}
                      height={cellSize}
                      rx={3}
                      fill={color}
                      className="cursor-pointer transition-all duration-150 hover:stroke-cyan-300 hover:stroke-2"
                      onMouseEnter={(e) => {
                        const rect = e.target.getBoundingClientRect();
                        setHoveredCell({
                          cell,
                          x: rect.left + rect.width / 2,
                          y: rect.top - 10,
                          dayName: WEEKDAYS_EN[w],
                        });
                      }}
                      onMouseLeave={() => setHoveredCell(null)}
                      tabIndex={0}
                      aria-label={`${WEEKDAYS_EN[w]} ${h}:00 - ${
                        hasData
                          ? `${Math.round(cell.study_seconds / 60)}m, ${cell.focus_score}% score`
                          : 'No data (<10m)'
                      }`}
                    />
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Floating Hover Tooltip */}
      {hoveredCell && (
        <div className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono text-slate-200 flex items-center justify-between gap-4">
          <div>
            <strong>{hoveredCell.dayName}</strong> {isBn ? 'সময়' : 'at'} <strong>{hoveredCell.cell.hour}:00</strong>
          </div>
          <div className="flex items-center gap-3">
            <span>{isBn ? 'সময়:' : 'Time:'} {Math.round((hoveredCell.cell.study_seconds || 0) / 60)} {isBn ? 'মিনিট' : 'min'}</span>
            <span className="font-bold text-cyan-300">
              {hoveredCell.cell.focus_score !== null
                ? `${hoveredCell.cell.focus_score}% ${isBn ? 'ফোকাস' : 'focus'}`
                : (isBn ? 'ডাটা অপ্রতুল' : 'Insufficient data')}
            </span>
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center justify-end gap-3 text-[11px] font-mono text-slate-400 pt-1">
        <span>{isBn ? 'স্কোর:' : 'Score:'}</span>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-[#1e293b]" title="< 10m" />
          <span>{isBn ? '<১০মি' : '<10m'}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-[#f43f5e]" title="< 50%" />
          <span>{isBn ? '<৫০%' : '<50%'}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-[#f59e0b]" title="50-70%" />
          <span>{isBn ? '৫০-৭০%' : '50-70%'}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-[#06b6d4]" title="70-85%" />
          <span>{isBn ? '৭০-৮৫%' : '70-85%'}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-[#10b981]" title="85%+" />
          <span>{isBn ? '৮৫%+' : '85%+'}</span>
        </div>
      </div>
    </div>
  );
}
