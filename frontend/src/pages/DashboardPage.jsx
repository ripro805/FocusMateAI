/**
 * FocusMate AI - Analytics Dashboard Page (DashboardPage)
 * Immersive, futuristic data visualization of cognitive focus, fatigue, chronotype,
 * and academic performance. Full parity between Authenticated students & Guests.
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Clock, Zap, Flame, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSync } from '../context/SyncContext.jsx';
import { useI18n } from '../i18n/I18nContext.jsx';
import * as sessionsApi from '../api/sessions.js';

import { useAnalytics } from '../components/dashboard/useAnalytics.js';
import EmptyState from '../components/dashboard/EmptyState.jsx';
import ChartCard from '../components/dashboard/ChartCard.jsx';
import RangeSelector from '../components/dashboard/RangeSelector.jsx';
import KpiCard from '../components/dashboard/KpiCard.jsx';
import GoalRing from '../components/dashboard/GoalRing.jsx';
import DailyTrendChart from '../components/dashboard/DailyTrendChart.jsx';
import StateDonut from '../components/dashboard/StateDonut.jsx';
import BestHoursChart from '../components/dashboard/BestHoursChart.jsx';
import WeekdayHourHeatmap from '../components/dashboard/WeekdayHourHeatmap.jsx';
import CalendarHeatmap from '../components/dashboard/CalendarHeatmap.jsx';
import SubjectCompare from '../components/dashboard/SubjectCompare.jsx';
import DurationSweetSpot from '../components/dashboard/DurationSweetSpot.jsx';
import InsightCards from '../components/dashboard/InsightCards.jsx';
import SessionTable from '../components/dashboard/SessionTable.jsx';
import { PhoneCard } from '../components/phone/PhoneCard.jsx';
import { PhoneHourChart } from '../components/phone/PhoneHourChart.jsx';
import { PhoneSubjectBars } from '../components/phone/PhoneSubjectBars.jsx';
import { WebAnalyticsSection } from '../components/dashboard/WebAnalyticsSection.jsx';
import { getPhoneAnalytics, getWebAnalytics } from '../api/analytics.js';
import { computePhoneAnalytics, computeWebAnalytics } from '../lib/analytics/index.js';

function formatHoursAndMins(seconds, isBn = true) {
  if (!seconds || seconds <= 0) return isBn ? '0 মিনিট' : '0m';
  const mins = Math.round(seconds / 60);
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours > 0) {
    return isBn ? `${hours} ঘণ্টা ${remMins} মি.` : `${hours}h ${remMins}m`;
  }
  return isBn ? `${remMins} মিনিট` : `${remMins}m`;
}

export default function DashboardPage() {
  const { isAuthenticated, user } = useAuth();
  const { getGuestSessions } = useSync();
  const { locale } = useI18n();
  const isBn = locale === 'bn';

  const {
    range,
    setRange,
    subjectId,
    setSubjectId,
    comparePrevious,
    setComparePrevious,
    isLoading,
    error,
    refetch,
    hasMinimumData,
    overview,
    daily,
    stateSplit,
    hourly,
    weekdayHour,
    heatmap,
    subjects,
    durationBuckets,
    insights,
    dailyGoalMinutes,
  } = useAnalytics('30d', null);

  const [sessionList, setSessionList] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [phoneAnalytics, setPhoneAnalytics] = useState(null);
  const [webAnalytics, setWebAnalytics] = useState(null);

  // Load phone analytics
  useEffect(() => {
    let cancelled = false;
    async function loadPhone() {
      try {
        if (isAuthenticated) {
          const p = await getPhoneAnalytics(range, subjectId);
          if (!cancelled) setPhoneAnalytics(p);
        } else {
          const local = await getGuestSessions();
          if (!cancelled) setPhoneAnalytics(computePhoneAnalytics(local, range, subjectId));
        }
      } catch (err) {
        console.warn('[DashboardPage] Phone analytics error:', err);
      }
    }
    loadPhone();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, getGuestSessions, range, subjectId]);

  // Load web analytics
  useEffect(() => {
    let cancelled = false;
    async function loadWeb() {
      try {
        if (isAuthenticated) {
          const w = await getWebAnalytics(range, subjectId);
          if (!cancelled) setWebAnalytics(w);
        } else {
          const local = await getGuestSessions();
          if (!cancelled) setWebAnalytics(computeWebAnalytics(local, range, subjectId));
        }
      } catch (err) {
        console.warn('[DashboardPage] Web analytics error:', err);
      }
    }
    loadWeb();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, getGuestSessions, range, subjectId]);

  // Load session records for SessionTable
  useEffect(() => {
    let isCancelled = false;
    async function loadSessions() {
      setLoadingSessions(true);
      try {
        if (isAuthenticated) {
          const res = await sessionsApi.listSessions();
          if (!isCancelled) {
            setSessionList(res && res.results ? res.results : Array.isArray(res) ? res : []);
          }
        } else {
          const local = await getGuestSessions();
          local.sort((a, b) => new Date(b.started_at) - new Date(a.started_at));
          if (!isCancelled) {
            setSessionList(local);
          }
        }
      } catch (err) {
        console.warn('[DashboardPage] Error loading session list:', err);
      } finally {
        if (!isCancelled) setLoadingSessions(false);
      }
    }

    loadSessions();
    return () => {
      isCancelled = true;
    };
  }, [isAuthenticated, getGuestSessions, range]);

  // Extract today's studied seconds from daily data
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayItem = daily.find((d) => d.date === todayStr);
  const todayStudiedSeconds = todayItem ? todayItem.study_seconds : 0;

  return (
    <div className="relative z-10 flex-1 max-w-7xl w-full mx-auto p-4 lg:p-8 flex flex-col gap-6">
      {/* Header & Range Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
            <h1 className="font-heading text-2xl lg:text-3xl font-black tracking-wide text-white">
              {isBn ? 'স্টাডি অ্যানালিটিক্স' : 'Study Analytics'}
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {isBn
              ? 'আপনার মনোযোগের গভীরতা, ক্লান্তি ও পড়ালেখার অভ্যাসের নির্ভুল গাণিতিক বিশ্লেষণ।'
              : 'Precision analytics for your focus depth, fatigue patterns, and daily study habits.'}
          </p>
        </div>

        {/* Refresh & Quick Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={refetch}
            disabled={isLoading}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-cyan-400 text-xs font-mono text-slate-300 hover:text-cyan-300 transition disabled:opacity-50"
            title={isBn ? 'রিফ্রেশ করুন' : 'Refresh analytics'}
          >
            <svg
              className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-cyan-400' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            <span>{isLoading ? (isBn ? 'হিসাব হচ্ছে...' : 'Computing...') : (isBn ? 'রিফ্রেশ' : 'Refresh')}</span>
          </button>
        </div>
      </div>

      {/* Range and Subject Filter Toolbar */}
      <RangeSelector
        range={range}
        onRangeChange={setRange}
        subjectId={subjectId}
        onSubjectChange={setSubjectId}
        subjects={subjects}
        comparePrevious={comparePrevious}
        onToggleCompare={() => setComparePrevious((p) => !p)}
      />

      {/* Main Body: Check Minimum Data Rule (3 sessions or 30 minutes in range) */}
      {!isLoading && !hasMinimumData ? (
        <EmptyState
          title={isBn ? 'বিশ্লেষণের জন্য পর্যাপ্ত ডাটা নেই' : 'Not Enough Data Yet'}
          description={
            isBn
              ? 'অর্থবহ বিশ্লেষণ ও চার্ট আনলক করতে এই সময়ে অন্তত ৩টি সেশন এবং ৩০ মিনিট পড়াশোনা সম্পন্ন করুন।'
              : 'Complete at least 3 sessions or 30 minutes of study in this range to unlock charts and insights.'
          }
        />
      ) : (
        <div className="flex flex-col gap-6">
          {/* Row 1: Executive KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Total Study Time */}
            <KpiCard
              title={isBn ? 'মোট পড়ার সময়' : 'Total Study Time'}
              value={overview ? Math.round(overview.total_seconds / 3600 * 10) / 10 : 0}
              unit={isBn ? 'ঘণ্টা' : 'hrs'}
              formattedValue={overview ? formatHoursAndMins(overview.total_seconds, isBn) : (isBn ? '০ মিনিট' : '0m')}
              icon={<Clock className="w-4 h-4 text-cyan-400" />}
              glowColor="cyan"
              delta={
                comparePrevious && overview?.delta_seconds !== undefined
                  ? {
                      absolute: Math.round(Math.abs(overview.delta_seconds) / 60),
                      percent:
                        overview.prev_total_seconds > 0
                          ? Math.round(
                              (overview.delta_seconds / overview.prev_total_seconds) * 100
                            )
                          : null,
                    }
                  : null
              }
              subtitle={
                overview && overview.sessions_count > 0
                  ? (isBn ? `মোট ${overview.sessions_count}টি সেশনে` : `Across ${overview.sessions_count} sessions`)
                  : null
              }
            />

            {/* Weighted Focus Score */}
            <KpiCard
              title={isBn ? 'ওয়েটেড ফোকাস স্কোর' : 'Weighted Focus Score'}
              value={overview?.weighted_focus_score || 0}
              unit="%"
              icon={<Zap className="w-4 h-4 text-emerald-400" />}
              glowColor="emerald"
              delta={
                comparePrevious && overview?.delta_focus_score !== undefined
                  ? {
                      absolute: Number(overview.delta_focus_score.toFixed(1)),
                      percent: null,
                    }
                  : null
              }
              subtitle={isBn ? 'গড় নয়, মোট সময়ের অনুপাত' : 'Time-weighted average'}
            />

            {/* Longest Focus Streak */}
            <KpiCard
              title={isBn ? 'দীর্ঘতম ফোকাস স্ট্রিক' : 'Longest Focus Streak'}
              value={
                overview ? Math.round((overview.best_focus_streak_seconds || 0) / 60) : 0
              }
              unit={isBn ? 'মিনিট' : 'min'}
              icon={<Flame className="w-4 h-4 text-violet-400" />}
              glowColor="violet"
              subtitle={isBn ? 'একটানা সর্বোচ্চ মনোযোগ' : 'Single uninterrupted stretch'}
            />

            {/* Fatigue Metric: Microsleeps & Yawns */}
            <KpiCard
              title={isBn ? 'ক্লান্তি ও তন্দ্রাভাব' : 'Fatigue & Drowsiness'}
              value={overview?.total_microsleeps || 0}
              unit={isBn ? 'বার' : 'events'}
              icon={<Moon className="w-4 h-4 text-amber-400" />}
              isInverse={true}
              glowColor="amber"
              subtitle={
                overview?.total_yawns !== undefined
                  ? (isBn ? `${overview.total_yawns} বার হাই তোলা হয়েছে` : `${overview.total_yawns} yawns detected`)
                  : null
              }
            />

            {/* Today's Goal Ring */}
            <div className="cyber-glass rounded-2xl border border-cyan-500/20 shadow-xl shadow-cyan-950/20 flex items-center justify-center">
              <GoalRing
                todaySeconds={todayStudiedSeconds}
                dailyGoalMinutes={dailyGoalMinutes}
              />
            </div>
          </div>

          {/* Row 2: Daily Trend & State Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <ChartCard
              title={isBn ? 'প্রতিদিনের পড়াশোনা ও ফোকাস ট্রেন্ড' : 'Daily Study & Focus Trend'}
              subtitle={isBn ? 'পড়ার সময়কাল (বার) এবং ওয়েটেড ফোকাস স্কোরের ধারা (লাইন)' : 'Study duration (bars) and weighted focus score (line)'}
              infoTooltip={isBn ? 'প্রতিদিনের মোট পড়াশোনার সময় (মিনিটে) এবং ওই দিনের ফোকাস স্কোর নির্দেশ করে।' : 'Shows daily total study minutes and weighted focus score.'}
              isLoading={isLoading}
              className="lg:col-span-8"
            >
              <DailyTrendChart dailyData={daily} />
            </ChartCard>

            <ChartCard
              title={isBn ? 'মনোযোগের স্টেট বিভাজন' : 'Attention State Split'}
              subtitle={isBn ? 'ফোকাস, রিডিং, অন্যমনস্ক ও তন্দ্রাচ্ছন্নতা' : 'Focused, reading, distracted & drowsy breakdown'}
              infoTooltip={isBn ? 'ক্যামেরা সেশনের চলাকালীন আপনি কত সময় গভীর মনোযোগে, বই পড়ার মোডে, অন্যমনস্ক হয়ে বা তন্দ্রাচ্ছন্ন ছিলেন তার অনুপাত।' : 'Proportion of session time spent focused, reading, distracted, or drowsy.'}
              isLoading={isLoading}
              className="lg:col-span-4"
            >
              <StateDonut stateSplit={stateSplit} />
            </ChartCard>
          </div>

          {/* Row 3: Rule-Based Insights Carousel / Cards */}
          {insights && insights.length > 0 && (
            <ChartCard
              title={isBn ? 'পার্সোনালাইজড ইনসাইটস' : 'Personalized Insights'}
              subtitle={isBn ? 'আপনার পড়াশোনার ডেটা বিশ্লেষণ করে তৈরি করা অটোমেটেড পরামর্শ' : 'Automated recommendations computed from your study history'}
              infoTooltip={isBn ? 'শতভাগ অন-ডিভাইস গাণিতিক নিয়মের মাধ্যমে আপনার মনোযোগের প্যাটার্ন চিহ্নিত করা হয়েছে।' : 'Deterministic rule-based insights computed from your session metrics.'}
              isLoading={isLoading}
            >
              <InsightCards insights={insights} language={locale} />
            </ChartCard>
          )}

          {/* Row 4: Chronotype & Peak Focus Window */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <ChartCard
              title={isBn ? '২৪ ঘণ্টার ফোকাস রিদম (Best Hours)' : '24-Hour Focus Rhythm (Best Hours)'}
              subtitle={isBn ? 'দিনের কোন সময়ে আপনার মস্তিষ্কের কার্যক্ষমতা সর্বোচ্চ থাকে' : 'Which hours of the day yield your highest focus'}
              infoTooltip={isBn ? '১০ মিনিটের কম ডেটা থাকা ঘণ্টাগুলো ধূসর হিসেবে বাদ দেওয়া হয়েছে।' : 'Hours with under 10 minutes of data are muted to avoid noise.'}
              isLoading={isLoading}
              className="lg:col-span-6"
            >
              <BestHoursChart
                hourlyData={hourly?.hourly || []}
                bestHours={hourly?.best_hours || []}
              />
            </ChartCard>

            <ChartCard
              title={isBn ? 'সাপ্তাহিক রুটিন হিটম্যাপ (Weekday × Hour)' : 'Weekly Routine Heatmap (Weekday × Hour)'}
              subtitle={isBn ? 'সপ্তাহের ৭ দিন ও ২৪ ঘণ্টার মনোযোগের হিটম্যাপ ম্যাট্রিক্স' : '7×24 attention matrix across the week'}
              infoTooltip={isBn ? 'রঙ যত গাঢ় সবুজ, ওই বারে ও সময়ে মনোযোগ তত বেশি ছিল।' : 'Darker emerald cells indicate higher focus scores.'}
              isLoading={isLoading}
              className="lg:col-span-6"
            >
              <WeekdayHourHeatmap matrixData={weekdayHour || []} />
            </ChartCard>
          </div>

          {/* Row 5: Consistency Calendar & Session Duration Sweet Spot */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <ChartCard
              title={isBn ? '২৬ সপ্তাহের পড়ার ক্যালেন্ডার হিটম্যাপ' : '26-Week Study Activity Heatmap'}
              subtitle={isBn ? 'অ্যাক্টিভিটি ক্যালেন্ডার ও লক্ষ্য অর্জনের দিনগুলো' : 'Activity calendar & daily goal hit markers'}
              infoTooltip={isBn ? '২৬ সপ্তাহ ব্যাপী পড়ার ঘনত্ব নির্দেশ করে।' : 'Shows study consistency over the past 26 weeks.'}
              isLoading={isLoading}
              className="lg:col-span-7"
            >
              <CalendarHeatmap heatmapData={heatmap} />
            </ChartCard>

            <ChartCard
              title={isBn ? 'আদর্শ সেশন দৈর্ঘ্য (Duration Sweet Spot)' : 'Session Duration Sweet Spot'}
              subtitle={isBn ? 'কতক্ষণ একনাগাড়ে পড়লে সবচেয়ে বেশি ফোকাস বজায় থাকে' : 'Optimal study duration for peak focus'}
              infoTooltip={isBn ? 'বিভিন্ন মেয়াদের সেশনে আপনার ফোকাস স্কোরের তুলনা।' : 'Compares focus scores across session length buckets.'}
              isLoading={isLoading}
              className="lg:col-span-5"
            >
              <DurationSweetSpot durationBuckets={durationBuckets} />
            </ChartCard>
          </div>

          {/* Row 6: Subject Comparison */}
          {subjects && subjects.length > 0 && (
            <ChartCard
              title={isBn ? 'বিষয়ভিত্তিক পারফরম্যান্স তুলনা' : 'Subject Performance Comparison'}
              subtitle={isBn ? 'বিভিন্ন বিষয়ে ব্যয়িত সময় এবং মনোযোগের তুলনামূলক চিত্র' : 'Time spent and focus score by subject'}
              infoTooltip={isBn ? 'প্রতিটি একাডেমিক বিষয়ে আপনার মোট সময় এবং ওয়েটেড ফোকাস স্কোরের তুলনা।' : 'Compares total study time and weighted focus per subject.'}
              isLoading={isLoading}
            >
              <SubjectCompare subjects={subjects} />
            </ChartCard>
          )}

          {/* Phone Usage Section */}
          {phoneAnalytics && (phoneAnalytics.has_data || phoneAnalytics.phone_sessions_count > 0) && (
            <div className="space-y-4">
              <PhoneCard phoneData={phoneAnalytics} lang={locale} />
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7">
                  <PhoneHourChart
                    hourlyData={phoneAnalytics.hourly}
                    approximate={phoneAnalytics.approximate}
                    lang={locale}
                  />
                </div>
                <div className="lg:col-span-5">
                  <PhoneSubjectBars
                    subjectsData={phoneAnalytics.by_subject}
                    lang={locale}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Web Companion Analytics Section (Module 10) */}
          <WebAnalyticsSection webData={webAnalytics} />

          {/* Row 7: Recorded Sessions Table */}
          <ChartCard
            title={isBn ? 'রেকর্ডকৃত স্টাডি সেশন তালিকা' : 'Recorded Study Sessions'}
            subtitle={isBn ? 'প্রতিটি সেশনের বিস্তারিত টাইমলাইন, ইভেন্ট ও ফোকাস স্কোর দেখতে ক্লিক করুন' : 'Click any session to inspect its 10s timeline, events, and focus score'}
            isLoading={loadingSessions}
          >
            <SessionTable sessions={sessionList} />
          </ChartCard>
        </div>
      )}
    </div>
  );
}
