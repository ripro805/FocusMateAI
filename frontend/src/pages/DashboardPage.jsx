/**
 * FocusMate AI - Analytics Dashboard Page (DashboardPage)
 * Immersive, futuristic data visualization of cognitive focus, fatigue, chronotype,
 * and academic performance. Full parity between Authenticated students & Guests.
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext.jsx';
import { useSync } from '../context/SyncContext.jsx';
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

function formatHoursAndMins(seconds) {
  if (!seconds || seconds <= 0) return '0মিনিট';
  const mins = Math.round(seconds / 60);
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours > 0) {
    return `${hours}ঘণ্টা ${remMins}মি.`;
  }
  return `${remMins} মিনিট`;
}

export default function DashboardPage() {
  const { isAuthenticated, user } = useAuth();
  const { getGuestSessions } = useSync();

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
              স্টাডি অ্যানালিটিক্স
            </h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300">
              MODULE 4
            </span>
            {isAuthenticated ? (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-violet-500/10 border border-violet-500/30 text-violet-300">
                CLOUD SYNC
              </span>
            ) : (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300">
                GUEST MODE (ON-DEVICE)
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-1">
            আপনার মনোযোগের গভীরতা, ক্লান্তি ও পড়ালেখার অভ্যাসের নির্ভুল গাণিতিক বিশ্লেষণ।
          </p>
        </div>

        {/* Refresh & Quick Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={refetch}
            disabled={isLoading}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-cyan-400 text-xs font-mono text-slate-300 hover:text-cyan-300 transition disabled:opacity-50"
            title="রিফ্রেশ করুন"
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
            <span>{isLoading ? 'হিসাব হচ্ছে...' : 'রিফ্রেশ'}</span>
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
          title="বিশ্লেষণের জন্য পর্যাপ্ত ডাটা নেই"
          description="অর্থবহ বিশ্লেষণ ও চার্ট আনলক করতে এই সময়ে অন্তত ৩টি সেশন এবং ৩০ মিনিট পড়াশোনা সম্পন্ন করুন।"
        />
      ) : (
        <div className="flex flex-col gap-6">
          {/* Row 1: Executive KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Total Study Time */}
            <KpiCard
              title="মোট পড়ার সময়"
              value={overview ? Math.round(overview.total_seconds / 3600 * 10) / 10 : 0}
              unit="ঘণ্টা"
              formattedValue={overview ? formatHoursAndMins(overview.total_seconds) : '০ মিনিট'}
              icon="⏱️"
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
                  ? `মোট ${overview.sessions_count}টি সেশনে`
                  : null
              }
            />

            {/* Weighted Focus Score */}
            <KpiCard
              title="ওয়েটেড ফোকাস স্কোর"
              value={overview?.weighted_focus_score || 0}
              unit="%"
              icon="⚡"
              glowColor="emerald"
              delta={
                comparePrevious && overview?.delta_focus_score !== undefined
                  ? {
                      absolute: Number(overview.delta_focus_score.toFixed(1)),
                      percent: null,
                    }
                  : null
              }
              subtitle="গড় নয়, মোট সময়ের অনুপাত"
            />

            {/* Longest Focus Streak */}
            <KpiCard
              title="দীর্ঘতম ফোকাস স্ট্রিক"
              value={
                overview ? Math.round((overview.best_focus_streak_seconds || 0) / 60) : 0
              }
              unit="মিনিট"
              icon="🔥"
              glowColor="violet"
              subtitle="একটানা সর্বোচ্চ মনোযোগ"
            />

            {/* Fatigue Metric: Microsleeps & Yawns */}
            <KpiCard
              title="ক্লান্তি ও তন্দ্রাভাব"
              value={overview?.total_microsleeps || 0}
              unit="বার"
              icon="😴"
              isInverse={true}
              glowColor="amber"
              subtitle={
                overview?.total_yawns !== undefined
                  ? `${overview.total_yawns} বার হাই তোলা হয়েছে`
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
              title="প্রতিদিনের পড়াশোনা ও ফোকাস ট্রেন্ড"
              subtitle="পড়ার সময়কাল (বার) এবং ওয়েটেড ফোকাস স্কোরের ধারা (লাইন)"
              infoTooltip="প্রতিদিনের মোট পড়াশোনার সময় (মিনিটে) এবং ওই দিনের ফোকাস স্কোর নির্দেশ করে। যে দিনগুলোতে আপনি পড়েননি সেগুলো ০ মিনিট হিসেবে দেখানো হয়েছে।"
              isLoading={isLoading}
              className="lg:col-span-8"
            >
              <DailyTrendChart dailyData={daily} />
            </ChartCard>

            <ChartCard
              title="মনোযোগের স্টেট বিভাজন"
              subtitle="ফোকাস, রিডিং, অন্যমনস্ক ও তন্দ্রাচ্ছন্নতা"
              infoTooltip="ক্যামেরা সেশনের চলাকালীন আপনি কত সময় গভীর মনোযোগে, বই পড়ার মোডে, অন্যমনস্ক হয়ে বা তন্দ্রাচ্ছন্ন ছিলেন তার অনুপাত।"
              isLoading={isLoading}
              className="lg:col-span-4"
            >
              <StateDonut stateSplit={stateSplit} />
            </ChartCard>
          </div>

          {/* Row 3: Rule-Based Insights Carousel / Cards */}
          {insights && insights.length > 0 && (
            <ChartCard
              title="পার্সোনালাইজড কৃত্রিম বুদ্ধিমত্তা ইনসাইটস"
              subtitle="আপনার পড়াশোনার ডেটা বিশ্লেষণ করে তৈরি করা অটোমেটেড পরামর্শ (নিয়ম-ভিত্তিক)"
              infoTooltip="কোনো বাহ্যিক সার্ভার বা এলএলএম নয়; শতভাগ অন-ডিভাইস গাণিতিক নিয়মের মাধ্যমে আপনার মনোযোগের প্যাটার্ন চিহ্নিত করা হয়েছে।"
              isLoading={isLoading}
            >
              <InsightCards insights={insights} language={user?.profile?.language || 'bn'} />
            </ChartCard>
          )}

          {/* Row 4: Chronotype & Peak Focus Window */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <ChartCard
              title="২৪ ঘণ্টার ফোকাস রিদম (Best Hours)"
              subtitle="দিনের কোন সময়ে আপনার মস্তিষ্কের কার্যক্ষমতা সর্বোচ্চ থাকে"
              infoTooltip="১০ মিনিটের কম ডেটা থাকা ঘণ্টাগুলো ধূসর হিসেবে বাদ দেওয়া হয়েছে, যাতে অল্প সময়ের সেশন আপনার সেরা সময় হিসেবে ভুল সংকেত না দেয়।"
              isLoading={isLoading}
              className="lg:col-span-6"
            >
              <BestHoursChart
                hourlyData={hourly?.hourly || []}
                bestHours={hourly?.best_hours || []}
              />
            </ChartCard>

            <ChartCard
              title="সাপ্তাহিক রুটিন হিটম্যাপ (Weekday × Hour)"
              subtitle="সপ্তাহের ৭ দিন ও ২৪ ঘণ্টার মনোযোগের হিটম্যাপ ম্যাট্রিক্স"
              infoTooltip="আপনার ৭×২৪ ঘণ্টা গ্রিড। রঙ যত গাঢ় সবুজ, ওই বারে ও সময়ে মনোযোগ তত বেশি ছিল।"
              isLoading={isLoading}
              className="lg:col-span-6"
            >
              <WeekdayHourHeatmap matrixData={weekdayHour || []} />
            </ChartCard>
          </div>

          {/* Row 5: Consistency Calendar & Session Duration Sweet Spot */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <ChartCard
              title="২৬ সপ্তাহের পড়ার ক্যালেন্ডার হিটম্যাপ"
              subtitle="GitHub-স্টাইল অ্যাক্টিভিটি ক্যালেন্ডার ও লক্ষ্য অর্জনের দিনগুলো"
              infoTooltip="২৬ সপ্তাহ (১৮২ দিন) ব্যাপী পড়ার ঘনত্ব নির্দেশ করে। ডট চিহ্নিত দিনগুলোতে আপনি সফলভাবে আপনার দৈনিক লক্ষ্য পূরণ করেছেন।"
              isLoading={isLoading}
              className="lg:col-span-7"
            >
              <CalendarHeatmap heatmapData={heatmap} />
            </ChartCard>

            <ChartCard
              title="আদর্শ সেশন দৈর্ঘ্য (Duration Sweet Spot)"
              subtitle="কতক্ষণ একনাগাড়ে পড়লে সবচেয়ে বেশি ফোকাস বজায় থাকে"
              infoTooltip="বিভিন্ন মেয়াদের সেশনে আপনার ফোকাস স্কোরের তুলনা। এটি আপনাকে নিজের জন্য আদর্শ সেশন দৈর্ঘ্য নির্ধারণে সাহায্য করে।"
              isLoading={isLoading}
              className="lg:col-span-5"
            >
              <DurationSweetSpot durationBuckets={durationBuckets} />
            </ChartCard>
          </div>

          {/* Row 6: Subject Comparison */}
          {subjects && subjects.length > 0 && (
            <ChartCard
              title="বিষয়ভিত্তিক পারফরম্যান্স তুলনা"
              subtitle="বিভিন্ন বিষয়ে ব্যয়িত সময় এবং মনোযোগের তুলনামূলক চিত্র"
              infoTooltip="প্রতিটি একাডেমিক বিষয়ে আপনার মোট সময় এবং ওয়েটেড ফোকাস স্কোরের তুলনা।"
              isLoading={isLoading}
            >
              <SubjectCompare subjects={subjects} />
            </ChartCard>
          )}

          {/* Phone Usage Section */}
          {phoneAnalytics && (phoneAnalytics.has_data || phoneAnalytics.phone_sessions_count > 0) && (
            <div className="space-y-4">
              <PhoneCard phoneData={phoneAnalytics} lang="bn" />
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7">
                  <PhoneHourChart
                    hourlyData={phoneAnalytics.hourly}
                    approximate={phoneAnalytics.approximate}
                    lang="bn"
                  />
                </div>
                <div className="lg:col-span-5">
                  <PhoneSubjectBars
                    subjectsData={phoneAnalytics.by_subject}
                    lang="bn"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Web Companion Analytics Section (Module 10) */}
          <WebAnalyticsSection webData={webAnalytics} />

          {/* Row 7: Recorded Sessions Table */}
          <ChartCard
            title="রেকর্ডকৃত স্টাডি সেশন তালিকা"
            subtitle="প্রতিটি সেশনের বিস্তারিত টাইমলাইন, ইভেন্ট ও ফোকাস স্কোর দেখতে ক্লিক করুন"
            isLoading={loadingSessions}
          >
            <SessionTable sessions={sessionList} />
          </ChartCard>
        </div>
      )}
    </div>
  );
}
