/**
 * FocusMate AI - Weekly Executive Report (WeeklyReportPage)
 * Comprehensive 7-day executive study digest with goal indicators, weekday trends,
 * delta comparisons vs previous week, top actionable insights, and print-ready PDF styling.
 */

import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext.jsx';
import { useSync } from '../context/SyncContext.jsx';
import { useI18n } from '../i18n/I18nContext.jsx';
import * as analyticsApi from '../api/analytics.js';
import * as pureAnalytics from '../lib/analytics/index.js';
import { HIGHLIGHT_TEMPLATES } from '../i18n/insights.js';

import ChartCard from '../components/dashboard/ChartCard.jsx';
import KpiCard from '../components/dashboard/KpiCard.jsx';
import InsightCards from '../components/dashboard/InsightCards.jsx';

const WEEKDAYS_BN = ['সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি', 'রবি'];
const WEEKDAYS_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function formatHoursAndMins(seconds, isBn) {
  if (!seconds || seconds <= 0) return isBn ? '০ মিনিট' : '0m';
  const mins = Math.round(seconds / 60);
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours > 0) return isBn ? `${hours}ঘণ্টা ${remMins}মি.` : `${hours}h ${remMins}m`;
  return isBn ? `${remMins} মিনিট` : `${remMins}m`;
}

function formatHourRange(bestHour, isBn) {
  if (!bestHour) return isBn ? 'তথ্য নেই' : 'No data';
  const start = bestHour.start_hour;
  const end = bestHour.end_hour;
  const formatH = (h) => {
    const ampm = h >= 12 ? 'PM' : 'AM';
    const displayH = h % 12 === 0 ? 12 : h % 12;
    return `${displayH}:00 ${ampm}`;
  };
  return `${formatH(start)} - ${formatH(end)}`;
}

// Compute current ISO week string: YYYY-Www
function getCurrentIsoWeek() {
  const now = new Date();
  const date = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((date - yearStart) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

// Navigate offset weeks (+1 or -1)
function shiftWeek(weekStr, delta) {
  const [yearStr, wStr] = weekStr.split('-W');
  let year = parseInt(yearStr, 10);
  let week = parseInt(wStr, 10) + delta;

  if (week < 1) {
    year -= 1;
    week = 52;
  } else if (week > 52) {
    year += 1;
    week = 1;
  }

  return `${year}-W${String(week).padStart(2, '0')}`;
}

export default function WeeklyReportPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { getGuestSessions } = useSync();
  const { locale } = useI18n();

  const currentWeekParam = searchParams.get('week') || getCurrentIsoWeek();

  const [isLoading, setIsLoading] = useState(true);
  const [report, setReport] = useState(null);
  const [error, setError] = useState(null);

  const tz = user?.profile?.timezone || pureAnalytics.getDefaultTimezone();
  const dailyGoalMinutes = user?.profile?.daily_goal_minutes || 120;
  const lang = locale || user?.profile?.language || 'bn';
  const isBn = lang === 'bn';

  useEffect(() => {
    let isCancelled = false;

    async function fetchReport() {
      setIsLoading(true);
      setError(null);

      try {
        if (isAuthenticated) {
          const res = await analyticsApi.getWeeklyReport(currentWeekParam);
          if (!isCancelled) setReport(res);
        } else {
          const guestSessions = await getGuestSessions();
          const localReport = pureAnalytics.computeWeeklyReport(
            guestSessions,
            currentWeekParam,
            tz,
            dailyGoalMinutes
          );
          if (!isCancelled) setReport(localReport);
        }
      } catch (err) {
        console.error('[WeeklyReportPage] Error loading report:', err);
        if (!isCancelled) {
          setError(err.message || (isBn ? 'রিপোর্ট লোড করা সম্ভব হয়নি' : 'Could not load weekly report'));
        }
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    }

    fetchReport();
    return () => {
      isCancelled = true;
    };
  }, [currentWeekParam, isAuthenticated, tz, dailyGoalMinutes, getGuestSessions]);

  const handleWeekChange = (newWeek) => {
    setSearchParams({ week: newWeek });
  };

  const handlePrint = () => {
    window.print();
  };

  const highlightMessage =
    report && report.highlight_code
      ? HIGHLIGHT_TEMPLATES[lang]?.[report.highlight_code] ||
        HIGHLIGHT_TEMPLATES.en[report.highlight_code] ||
        (isBn ? 'সাপ্তাহিক রিপোর্ট তৈরি সম্পন্ন হয়েছে।' : 'Weekly report is ready.')
      : '';

  return (
    <div className="weekly-report-container relative z-10 flex-1 max-w-5xl w-full mx-auto p-4 lg:p-8 flex flex-col gap-6 font-sans">
      {/* Print Specific Inline Styles */}
      <style>{`
        @media print {
          body {
            background: #ffffff !important;
            color: #000000 !important;
          }
          .no-print, header, footer, nav, button, .bottom-tabs {
            display: none !important;
          }
          .weekly-report-container {
            max-width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .cyber-glass {
            background: #ffffff !important;
            border: 1px solid #e2e8f0 !important;
            box-shadow: none !important;
            color: #0f172a !important;
          }
          .text-white {
            color: #0f172a !important;
          }
          .text-slate-400, .text-slate-500 {
            color: #475569 !important;
          }
          .text-cyan-400, .text-emerald-400 {
            color: #0284c7 !important;
          }
        }
      `}</style>

      {/* Week Navigation Toolbar (Hidden when printing) */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-violet-400 animate-pulse" />
            <h1 className="font-heading text-xl md:text-2xl font-black text-white">
              {isBn ? 'সাপ্তাহিক স্টাডি রিপোর্ট' : 'Weekly Study Report'}
            </h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-violet-500/10 border border-violet-500/30 text-violet-300">
              {currentWeekParam}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {isBn
              ? `${report?.start_date} হতে ${report?.end_date} তারিখের বিস্তারিত পর্যালোচনা`
              : `Detailed review from ${report?.start_date || '—'} to ${report?.end_date || '—'}`}
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Week Shift Buttons */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => handleWeekChange(shiftWeek(currentWeekParam, -1))}
              className="px-2.5 py-1 rounded-lg text-xs font-mono text-slate-400 hover:text-white hover:bg-slate-900 transition"
              title={isBn ? 'আগের সপ্তাহ' : 'Previous Week'}
            >
              {isBn ? '← আগের সপ্তাহ' : '← Prev Week'}
            </button>
            <button
              onClick={() => handleWeekChange(getCurrentIsoWeek())}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono transition ${
                currentWeekParam === getCurrentIsoWeek()
                  ? 'bg-violet-600 text-white font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              {isBn ? 'বর্তমান' : 'Current'}
            </button>
            <button
              onClick={() => handleWeekChange(shiftWeek(currentWeekParam, 1))}
              className="px-2.5 py-1 rounded-lg text-xs font-mono text-slate-400 hover:text-white hover:bg-slate-900 transition"
              title={isBn ? 'পরের সপ্তাহ' : 'Next Week'}
            >
              {isBn ? 'পরের সপ্তাহ →' : 'Next Week →'}
            </button>
          </div>

          {/* Print / Export Button */}
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs font-mono shadow-lg shadow-cyan-500/20 transition"
          >
            <span>🖨️</span>
            <span>{isBn ? 'প্রিন্ট / PDF' : 'Print / PDF'}</span>
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
          <svg className="w-8 h-8 animate-spin text-violet-400" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <span className="text-xs font-mono text-violet-300">
            {isBn ? 'সাপ্তাহিক রিপোর্ট তৈরি হচ্ছে...' : 'Generating weekly report...'}
          </span>
        </div>
      ) : error || !report ? (
        <div className="p-8 rounded-2xl cyber-glass border border-rose-500/30 text-center space-y-3">
          <div className="text-3xl">⚠️</div>
          <h2 className="text-lg font-bold text-white">
            {isBn ? 'রিপোর্ট লোড করা যায়নি' : 'Could not load report'}
          </h2>
          <p className="text-xs text-rose-300">
            {error || (isBn ? 'কোনো ডাটা পাওয়া যায়নি।' : 'No data available.')}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {/* Highlight Motivational Banner */}
          {highlightMessage && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-2xl bg-gradient-to-r from-violet-950/80 via-slate-900/90 to-cyan-950/80 border border-violet-500/30 shadow-xl flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl">🎖️</span>
                <div>
                  <h3 className="font-heading text-sm md:text-base font-bold text-white">
                    {isBn ? 'সাপ্তাহিক হাইলাইট' : 'Weekly Highlight'}
                  </h3>
                  <p className="text-xs text-violet-200 mt-0.5">{highlightMessage}</p>
                </div>
              </div>
              <span className="text-xs font-mono text-slate-400 hidden sm:inline">
                {report.start_date} – {report.end_date}
              </span>
            </motion.div>
          )}

          {/* Executive KPI 4-Card Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              title={isBn ? 'মোট পড়ার সময়' : 'Total Study Time'}
              value={Math.round((report.study_seconds / 3600) * 10) / 10}
              unit={isBn ? 'ঘণ্টা' : 'hrs'}
              formattedValue={formatHoursAndMins(report.study_seconds, isBn)}
              icon="⏱️"
              glowColor="cyan"
              delta={
                report.delta?.study_seconds_delta !== undefined
                  ? {
                      absolute: Math.round(Math.abs(report.delta.study_seconds_delta) / 60),
                      percent:
                        report.previous_week?.study_seconds > 0
                          ? Math.round(
                              (report.delta.study_seconds_delta /
                                report.previous_week.study_seconds) *
                                100
                            )
                          : null,
                    }
                  : null
              }
              subtitle={isBn ? 'আগের সপ্তাহের তুলনায়' : 'vs previous week'}
            />

            <KpiCard
              title={isBn ? 'ওয়েটেড ফোকাস স্কোর' : 'Weighted Focus Score'}
              value={report.focus_score || 0}
              unit="%"
              icon="⚡"
              glowColor="emerald"
              delta={
                report.delta?.focus_score_delta !== undefined
                  ? {
                      absolute: Math.abs(report.delta.focus_score_delta),
                      percent: null,
                    }
                  : null
              }
              subtitle={isBn ? 'গড় নয়, মোট সময়ের অনুপাত' : 'Time-weighted ratio'}
            />

            <KpiCard
              title={isBn ? 'পড়াশোনার দিন সংখ্যা' : 'Days Studied'}
              value={report.days_studied || 0}
              unit={isBn ? 'দিন' : 'days'}
              icon="📅"
              glowColor="violet"
              subtitle={isBn ? '৭ দিনের মধ্যে সক্রিয় দিন' : 'Active days out of 7'}
            />

            <KpiCard
              title={isBn ? 'দৈনিক লক্ষ্য পূরণ' : 'Daily Goal Hits'}
              value={(report.goal_hit_days || []).filter(Boolean).length}
              unit={isBn ? 'দিন' : 'days'}
              icon="🎯"
              glowColor="amber"
              subtitle={isBn ? `টার্গেট: ${dailyGoalMinutes} মিনিট / দিন` : `Target: ${dailyGoalMinutes} min / day`}
            />
          </div>

          {/* 7-Day Goal Indicators Strip */}
          <ChartCard
            title={isBn ? 'দৈনিক লক্ষ্য পূরণ স্ট্যাটাস (৭ দিন)' : '7-Day Daily Goal Status'}
            subtitle={
              isBn
                ? 'প্রতিদিন ১২০ মিনিট (অথবা আপনার নির্ধারিত লক্ষ্য) পড়াশোনা সম্পন্ন হয়েছে কিনা'
                : 'Whether your daily study target was reached each day'
            }
          >
            <div className="grid grid-cols-7 gap-2 text-center">
              {(report.daily_breakdown || []).map((day, idx) => {
                const isHit = day.goal_hit;
                const weekdayName = isBn ? WEEKDAYS_BN[idx] : WEEKDAYS_EN[idx];
                const dayMins = Math.round(day.study_seconds / 60);

                return (
                  <div
                    key={idx}
                    className={`p-3 rounded-2xl border flex flex-col items-center justify-between gap-1.5 transition-all ${
                      isHit
                        ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                        : day.study_seconds > 0
                        ? 'bg-slate-900 border-slate-700 text-slate-300'
                        : 'bg-slate-950 border-slate-800 text-slate-600'
                    }`}
                  >
                    <span className="text-[11px] font-mono font-bold">{weekdayName}</span>
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs ${
                        isHit
                          ? 'bg-emerald-500 text-slate-950 shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                          : day.study_seconds > 0
                          ? 'bg-slate-800 text-slate-300'
                          : 'bg-slate-900 text-slate-600'
                      }`}
                    >
                      {isHit ? '✓' : day.study_seconds > 0 ? '•' : '—'}
                    </div>
                    <span className="text-[10px] font-mono">
                      {isBn ? `${dayMins}মি.` : `${dayMins}m`}
                    </span>
                  </div>
                );
              })}
            </div>
          </ChartCard>

          {/* Weekly Highlights 4-Box Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Best Day */}
            <div className="p-4 rounded-2xl cyber-glass border border-emerald-500/25">
              <span className="text-[10px] font-mono text-emerald-400 uppercase">
                {isBn ? 'সেরা ফোকাসের দিন' : 'Best Focus Day'}
              </span>
              <p className="font-heading text-lg font-bold text-white mt-1">
                {report.best_day ? report.best_day.date : isBn ? 'ডাটা নেই' : 'No data'}
              </p>
              <p className="text-xs font-mono text-slate-400 mt-0.5">
                {isBn ? 'স্কোর:' : 'Score:'}{' '}
                <strong className="text-emerald-400">{report.best_day?.focus_score}%</strong> (
                {Math.round((report.best_day?.study_seconds || 0) / 60)}
                {isBn ? 'মি.' : 'm'})
              </p>
            </div>

            {/* Challenging Day */}
            <div className="p-4 rounded-2xl cyber-glass border border-amber-500/25">
              <span className="text-[10px] font-mono text-amber-400 uppercase">
                {isBn ? 'কঠিন দিন (সর্বনিম্ন স্কোর)' : 'Challenging Day (Lowest)'}
              </span>
              <p className="font-heading text-lg font-bold text-white mt-1">
                {report.worst_day ? report.worst_day.date : isBn ? 'ডাটা নেই' : 'No data'}
              </p>
              <p className="text-xs font-mono text-slate-400 mt-0.5">
                {isBn ? 'স্কোর:' : 'Score:'}{' '}
                <strong className="text-amber-400">{report.worst_day?.focus_score}%</strong>
              </p>
            </div>

            {/* Peak Focus Window */}
            <div className="p-4 rounded-2xl cyber-glass border border-cyan-500/25">
              <span className="text-[10px] font-mono text-cyan-400 uppercase">
                {isBn ? 'সেরা মনোযোগের সময়' : 'Peak Focus Window'}
              </span>
              <p className="font-heading text-base font-bold text-white mt-1">
                {formatHourRange(report.best_hour_window, isBn)}
              </p>
              <p className="text-xs font-mono text-slate-400 mt-0.5">
                {report.best_hour_window
                  ? isBn
                    ? `গড় স্কোর ${report.best_hour_window.focus_score}%`
                    : `Avg score ${report.best_hour_window.focus_score}%`
                  : isBn
                    ? 'পর্যাপ্ত ডাটা নেই'
                    : 'Not enough data'}
              </p>
            </div>

            {/* Top Subject */}
            <div className="p-4 rounded-2xl cyber-glass border border-violet-500/25">
              <span className="text-[10px] font-mono text-violet-400 uppercase">
                {isBn ? 'শীর্ষ পঠিত বিষয়' : 'Top Subject'}
              </span>
              <p className="font-heading text-base font-bold text-white mt-1 truncate">
                {report.top_subject?.subject_name || (isBn ? 'সাধারণ' : 'General')}
              </p>
              <p className="text-xs font-mono text-slate-400 mt-0.5">
                {report.top_subject
                  ? `${formatHoursAndMins(report.top_subject.study_seconds, isBn)} (${report.top_subject.focus_score}%)`
                  : isBn
                    ? 'কোনো বিষয় নেই'
                    : 'No subject'}
              </p>
            </div>
          </div>

          {/* Top 3 Actionable Weekly Insights */}
          <ChartCard
            title={isBn ? 'এই সপ্তাহের সেরা ৩টি সুপারিশ ও ইনসাইট' : 'Top 3 Weekly Insights & Tips'}
            subtitle={
              isBn
                ? 'আগামী সপ্তাহে আরও ভালো ফলাফলের জন্য করণীয়'
                : 'Actionable recommendations for next week'
            }
          >
            <InsightCards insights={report.insights || []} language={lang} />
          </ChartCard>
        </div>
      )}
    </div>
  );
}
