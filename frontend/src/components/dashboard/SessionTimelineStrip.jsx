/**
 * FocusMate AI - SessionTimelineStrip Component
 * Interactive horizontal timeline displaying run-length decoded states, event markers,
 * and key analytical moments (longest focus streak, longest distraction, first drowsy moment).
 */
import React, { useState } from 'react';
import { STATE_COLORS } from '../../lib/analytics/timeline.js';

function formatOffset(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s < 10 ? '0' : ''}${s}s`;
}

export default function SessionTimelineStrip({
  segments = [],
  events = [],
  moments = null,
  durationSeconds = 0,
}) {
  const [hoveredItem, setHoveredItem] = useState(null);

  if (!segments || segments.length === 0 || durationSeconds === 0) {
    return (
      <div className="w-full py-6 text-center text-xs text-slate-500 font-mono">
        টাইমলাইন ডাটা অনুপলব্ধ (No timeline data)
      </div>
    );
  }

  // Generate tick markers every 5 or 10 minutes depending on duration
  const tickIntervalSec = durationSeconds > 3600 ? 900 : 300; // 15m or 5m
  const ticks = [];
  for (let t = 0; t <= durationSeconds; t += tickIntervalSec) {
    ticks.push(t);
  }

  return (
    <div className="w-full flex flex-col gap-4">
      {/* Auto Moments Highlights */}
      {moments && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-mono">
          {moments.longest_focus_run && (
            <div className="p-2.5 rounded-xl bg-emerald-950/40 border border-emerald-500/30 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-emerald-400">🔥</span>
                <span className="text-slate-300">দীর্ঘতম ফোকাস:</span>
              </div>
              <strong className="text-emerald-400">
                {formatOffset(moments.longest_focus_run.seconds)}
              </strong>
            </div>
          )}

          {moments.longest_distraction_run && (
            <div className="p-2.5 rounded-xl bg-amber-950/40 border border-amber-500/30 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-amber-400">⚡</span>
                <span className="text-slate-300">বড় ডিস্ট্রাকশন:</span>
              </div>
              <strong className="text-amber-400">
                {formatOffset(moments.longest_distraction_run.seconds)}
              </strong>
            </div>
          )}

          {moments.first_drowsy_moment && (
            <div className="p-2.5 rounded-xl bg-rose-950/40 border border-rose-500/30 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-rose-400">💤</span>
                <span className="text-slate-300">প্রথম ক্লান্তি:</span>
              </div>
              <strong className="text-rose-400">
                {formatOffset(moments.first_drowsy_moment.start_offset)} এ
              </strong>
            </div>
          )}
        </div>
      )}

      {/* Main Horizontal Timeline Strip */}
      <div className="relative pt-6 pb-2">
        {/* Event Pins above strip */}
        <div className="relative w-full h-5 mb-1 pointer-events-none">
          {events.map((evt, idx) => {
            const leftPct = Math.min(100, Math.max(0, (evt.offset_seconds / durationSeconds) * 100));
            const iconMap = {
              yawn: '🥱',
              microsleep: '💤',
              alert_l1: '🟡',
              alert_l2: '🟠',
              alert_l3: '🔴',
              mode_reading_on: '📖',
            };
            const icon = iconMap[evt.type] || '📌';

            return (
              <div
                key={idx}
                style={{ left: `${leftPct}%` }}
                className="absolute -top-1 -translate-x-1/2 flex flex-col items-center pointer-events-auto cursor-pointer"
                onMouseEnter={() =>
                  setHoveredItem({
                    title: `ইভেন্ট: ${evt.type}`,
                    offset: evt.offset_seconds,
                    extra: evt.payload ? JSON.stringify(evt.payload) : null,
                  })
                }
                onMouseLeave={() => setHoveredItem(null)}
              >
                <span className="text-xs">{icon}</span>
                <span className="w-0.5 h-2 bg-slate-600" />
              </div>
            );
          })}
        </div>

        {/* Segmented Color Bar */}
        <div className="w-full h-7 rounded-xl overflow-hidden flex bg-slate-900 border border-slate-700 shadow-inner">
          {segments.map((seg, idx) => {
            const widthPct = (seg.seconds / durationSeconds) * 100;
            const color = STATE_COLORS[seg.state] || STATE_COLORS.away;

            return (
              <div
                key={idx}
                style={{ width: `${widthPct}%`, backgroundColor: color }}
                className="h-full hover:brightness-125 cursor-pointer transition-all border-r border-slate-950/20"
                onMouseEnter={() =>
                  setHoveredItem({
                    title: `স্টেট: ${seg.state}`,
                    offset: seg.start_offset,
                    duration: seg.seconds,
                  })
                }
                onMouseLeave={() => setHoveredItem(null)}
              />
            );
          })}
        </div>

        {/* Time Ticks below strip */}
        <div className="relative w-full h-4 mt-1.5 font-mono text-[9px] text-slate-500 select-none">
          {ticks.map((t) => {
            const leftPct = (t / durationSeconds) * 100;
            return (
              <div
                key={t}
                style={{ left: `${leftPct}%` }}
                className="absolute -translate-x-1/2 flex flex-col items-center"
              >
                <span className="w-0.5 h-1.5 bg-slate-700 mb-0.5" />
                <span>{formatOffset(t)}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Hover Info Tooltip */}
      {hoveredItem && (
        <div className="p-2.5 rounded-xl bg-slate-900 border border-cyan-500/40 text-xs font-mono text-slate-200 flex items-center justify-between gap-4">
          <div>
            <strong>{hoveredItem.title}</strong>
            {hoveredItem.extra && <span className="text-slate-400 ml-2">({hoveredItem.extra})</span>}
          </div>
          <div className="flex items-center gap-3">
            <span>সময়: {formatOffset(hoveredItem.offset)}</span>
            {hoveredItem.duration && (
              <span className="text-cyan-300">ব্যাপ্তি: {formatOffset(hoveredItem.duration)}</span>
            )}
          </div>
        </div>
      )}

      {/* State Legend */}
      <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-mono text-slate-400 pt-2 border-t border-slate-800/80">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-[#10B981]" />
          <span>ফোকাস</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-[#06B6D4]" />
          <span>রিডিং</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-[#F59E0B]" />
          <span>অন্যমনস্ক</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-[#F43F5E]" />
          <span>ঘুমঘুম</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-[#64748B]" />
          <span>অনুপস্থিত</span>
        </div>
      </div>
    </div>
  );
}
