/**
 * FocusMate AI - GoalRing Component
 * Radial progress gauge showing today's study progress toward the daily target.
 */
import React from 'react';
import { useI18n } from '../../i18n/I18nContext.jsx';

export default function GoalRing({
  todaySeconds = 0,
  dailyGoalMinutes = 120,
}) {
  const { locale } = useI18n();
  const isBn = locale === 'bn';
  const todayMinutes = Math.round(todaySeconds / 60);
  const percent = dailyGoalMinutes > 0 ? Math.min(100, Math.round((todayMinutes / dailyGoalMinutes) * 100)) : 0;
  const isGoalHit = percent >= 100;

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  return (
    <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
      <div className="relative w-24 h-24 flex-shrink-0 flex items-center justify-center">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r={radius}
            className="text-slate-800"
            strokeWidth="8"
            stroke="currentColor"
            fill="transparent"
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            className={`transition-all duration-700 ease-out ${
              isGoalHit ? 'text-emerald-400' : 'text-cyan-400'
            }`}
            strokeWidth="8"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            stroke="currentColor"
            fill="transparent"
          />
        </svg>
        <div className="absolute flex flex-col items-center justify-center text-center">
          <span className="font-heading font-black text-lg text-white">{percent}%</span>
          <span className="text-[9px] font-mono uppercase text-slate-400">{isBn ? 'লক্ষ্য' : 'GOAL'}</span>
        </div>
      </div>

      <div className="flex-1">
        <div className="text-xs font-mono text-slate-400 uppercase tracking-wider">
          {isBn ? 'আজকের পড়ার লক্ষ্য' : "Today's Goal"}
        </div>
        <div className="text-xl font-bold text-white mt-1">
          {todayMinutes} <span className="text-xs font-normal text-slate-400">/ {dailyGoalMinutes} {isBn ? 'মিনিট' : 'min'}</span>
        </div>
        <div className="mt-1 text-xs">
          {isGoalHit ? (
            <span className="text-emerald-400 font-semibold flex items-center gap-1">
              <span>🎉</span> {isBn ? 'লক্ষ্য পূরণ হয়েছে!' : 'Daily goal achieved!'}
            </span>
          ) : (
            <span className="text-slate-400">
              {isBn ? 'বাকি আছে:' : 'Remaining:'}{' '}
              <strong className="text-cyan-300">
                {Math.max(0, dailyGoalMinutes - todayMinutes)} {isBn ? 'মিনিট' : 'min'}
              </strong>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
