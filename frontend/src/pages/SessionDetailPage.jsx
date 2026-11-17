/**
 * FocusMate AI - Single Session Deep Dive (SessionDetailPage)
 * Granular analysis of a single study session: interactive timeline strip,
 * state distribution, event markers, auto-detected cognitive moments, and notes editor.
 */

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext.jsx';
import { useSync } from '../context/SyncContext.jsx';
import * as analyticsApi from '../api/analytics.js';
import * as sessionsApi from '../api/sessions.js';
import * as pureAnalytics from '../lib/analytics/index.js';
import { STATE_COLORS } from '../lib/analytics/timeline.js';

import ChartCard from '../components/dashboard/ChartCard.jsx';
import SessionTimelineStrip from '../components/dashboard/SessionTimelineStrip.jsx';

function formatDuration(seconds) {
  if (!seconds || seconds <= 0) return '০ মি.';
  const m = Math.round(seconds / 60);
  const h = Math.floor(m / 60);
  const remM = m % 60;
  if (h > 0) return `${h}ঘণ্টা ${remM}মি.`;
  return `${remM} মিনিট`;
}

export default function SessionDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { getGuestSessions, removeSession } = useSync();

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timelineData, setTimelineData] = useState(null);
  const [sessionData, setSessionData] = useState(null);

  // Notes editing state
  const [notes, setNotes] = useState('');
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    let isCancelled = false;

    async function loadSessionDetail() {
      setIsLoading(true);
      setError(null);

      try {
        if (isAuthenticated) {
          // Logged-in: Call timeline & session API
          const [tlRes, sRes] = await Promise.all([
            analyticsApi.getSessionTimeline(id),
            sessionsApi.getSession(id).catch(() => null),
          ]);

          if (isCancelled) return;
          if (!tlRes) {
            setError('সেশনটি খুঁজে পাওয়া যায়নি (Session not found)');
            return;
          }

          setTimelineData(tlRes);
          setSessionData(sRes || tlRes);
          setNotes(tlRes.notes || (sRes && sRes.notes) || '');
        } else {
          // Guest mode: Read local session from IndexedDB
          const guestSessions = await getGuestSessions();
          const target = guestSessions.find(
            (s) => String(s.id) === String(id) || String(s.client_id) === String(id)
          );

          if (isCancelled) return;
          if (!target) {
            setError('সেশনটি লোকাল স্টোরেজে পাওয়া যায়নি');
            return;
          }

          const decoded = pureAnalytics.decodeTimeline(target);
          setTimelineData(decoded);
          setSessionData(target);
          setNotes(target.notes || '');
        }
      } catch (err) {
        console.error('[SessionDetailPage] Failed to load session:', err);
        if (!isCancelled) setError(err.message || 'সেশন লোড করতে ব্যর্থ হয়েছে');
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    }

    loadSessionDetail();
    return () => {
      isCancelled = true;
    };
  }, [id, isAuthenticated, getGuestSessions]);

  // Handle Save Notes
  const handleSaveNotes = async () => {
    setIsSavingNotes(true);
    setSaveSuccess(false);

    try {
      if (isAuthenticated) {
        await sessionsApi.updateSession(id, { notes });
      } else {
        // Guest mode: save notes in IndexedDB
        // Session update in guest mode
        const targetId = sessionData?.client_id || id;
        const guestSessions = await getGuestSessions();
        const found = guestSessions.find(
          (s) => String(s.client_id) === String(targetId) || String(s.id) === String(targetId)
        );
        if (found) {
          found.notes = notes;
          // Trigger save via session recorder / sync context if available
        }
      }
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      alert(`নোট সেভ করতে সমস্যা হয়েছে: ${err.message}`);
    } finally {
      setIsSavingNotes(false);
    }
  };

  // Handle Delete Session
  const handleDelete = async () => {
    if (!confirm('আপনি কি নিশ্চিত যে এই সেশনটি ডিলিট করতে চান?')) return;
    try {
      await removeSession(id, !isAuthenticated);
      navigate('/dashboard');
    } catch (err) {
      alert(`ডিলিট করতে সমস্যা হয়েছে: ${err.message}`);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <svg className="w-8 h-8 animate-spin text-cyan-400" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
        <span className="text-xs font-mono text-cyan-300">সেশন টাইমলাইন লোড হচ্ছে...</span>
      </div>
    );
  }

  if (error || !timelineData) {
    return (
      <div className="max-w-2xl mx-auto my-12 p-8 rounded-2xl cyber-glass border border-rose-500/30 text-center space-y-4">
        <div className="text-3xl">⚠️</div>
        <h2 className="text-lg font-bold text-white">সেশন লোড করা সম্ভব হয়নি</h2>
        <p className="text-xs text-rose-300">{error || 'সেশনটি মুছে ফেলা হয়েছে অথবা অনুপলব্ধ।'}</p>
        <button
          onClick={() => navigate('/dashboard')}
          className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono text-cyan-400 hover:border-cyan-400 transition"
        >
          ← ড্যাশবোর্ডে ফিরে যান
        </button>
      </div>
    );
  }

  // Format date & time
  const startDate = new Date(timelineData.started_at);
  const formattedDate = startDate.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const formattedTime = `${startDate.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  })} - ${new Date(timelineData.ended_at).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  })}`;

  const subName = timelineData.subject_name || 'সাধারণ';
  const subColor = timelineData.subject_color || '#94A3B8';

  const durationSec = timelineData.duration_seconds || 1;
  const focusScore = timelineData.focus_score ?? 0;

  // State times
  const focusedSec = sessionData?.focused_seconds ?? 0;
  const readingSec = sessionData?.reading_seconds ?? 0;
  const distractedSec = sessionData?.distracted_seconds ?? 0;
  const drowsySec = sessionData?.drowsy_seconds ?? 0;
  const awaySec = sessionData?.away_seconds ?? 0;

  return (
    <div className="relative z-10 flex-1 max-w-7xl w-full mx-auto p-4 lg:p-8 flex flex-col gap-6">
      {/* Back button & Action Row */}
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-xs font-mono text-slate-400 hover:text-cyan-300 transition"
        >
          <span>←</span>
          <span>ড্যাশবোর্ডে ফিরে যান</span>
        </Link>

        <button
          onClick={handleDelete}
          className="px-3 py-1.5 rounded-xl bg-rose-950/40 border border-rose-500/30 hover:border-rose-400 text-rose-300 text-xs font-mono transition"
        >
          🗑️ সেশন মুছে ফেলুন
        </button>
      </div>

      {/* Session Hero Banner */}
      <div className="cyber-glass rounded-2xl border border-cyan-500/20 p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold"
              style={{
                backgroundColor: `${subColor}20`,
                borderColor: `${subColor}60`,
                color: subColor,
                borderWidth: '1px',
              }}
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: subColor }} />
              {subName}
            </span>
            <span className="text-xs font-mono text-slate-400">{formattedDate}</span>
            <span className="text-xs font-mono text-slate-500">• {formattedTime}</span>
          </div>

          <h1 className="font-heading text-xl md:text-2xl font-black text-white">
            স্টাডি সেশন বিশ্লেষণ
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            আইডি: <span className="text-slate-500">{timelineData.session_id}</span>
          </p>
        </div>

        {/* Score & Duration Badges */}
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-[10px] font-mono text-slate-400 uppercase">মোট সময়কাল</div>
            <div className="font-heading text-lg md:text-xl font-bold text-white">
              {formatDuration(durationSec)}
            </div>
          </div>

          <div
            className={`px-4 py-2.5 rounded-2xl border flex flex-col items-center justify-center ${
              focusScore >= 80
                ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                : focusScore >= 60
                ? 'bg-cyan-950/60 border-cyan-500/50 text-cyan-300'
                : 'bg-rose-950/60 border-rose-500/50 text-rose-300'
            }`}
          >
            <span className="text-[10px] font-mono uppercase tracking-wider">ফোকাস স্কোর</span>
            <span className="font-heading text-2xl font-black">{focusScore}%</span>
          </div>
        </div>
      </div>

      {/* Telemetry Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
          <span className="text-[10px] font-mono text-slate-400 uppercase">ফোকাসড সময়</span>
          <p className="font-mono text-sm font-bold text-emerald-400 mt-1">
            {formatDuration(focusedSec)}
          </p>
          <span className="text-[10px] text-slate-500 font-mono">
            {Math.round((focusedSec / durationSec) * 100)}%
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
          <span className="text-[10px] font-mono text-slate-400 uppercase">রিডিং মোড</span>
          <p className="font-mono text-sm font-bold text-cyan-400 mt-1">
            {formatDuration(readingSec)}
          </p>
          <span className="text-[10px] text-slate-500 font-mono">
            {Math.round((readingSec / durationSec) * 100)}%
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
          <span className="text-[10px] font-mono text-slate-400 uppercase">অন্যমনস্ক</span>
          <p className="font-mono text-sm font-bold text-amber-400 mt-1">
            {formatDuration(distractedSec)}
          </p>
          <span className="text-[10px] text-slate-500 font-mono">
            {Math.round((distractedSec / durationSec) * 100)}%
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
          <span className="text-[10px] font-mono text-slate-400 uppercase">তন্দ্রাচ্ছন্ন</span>
          <p className="font-mono text-sm font-bold text-rose-400 mt-1">
            {formatDuration(drowsySec)}
          </p>
          <span className="text-[10px] text-slate-500 font-mono">
            {Math.round((drowsySec / durationSec) * 100)}%
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
          <span className="text-[10px] font-mono text-slate-400 uppercase">মাইক্রোস্লিপ / হাই</span>
          <p className="font-mono text-sm font-bold text-indigo-400 mt-1">
            {sessionData?.microsleep_count || 0} / {sessionData?.yawn_count || 0}
          </p>
          <span className="text-[10px] text-slate-500 font-mono">
            ব্লিংক: {sessionData?.blink_count || 0}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
          <span className="text-[10px] font-mono text-slate-400 uppercase">স্মার্ট অ্যালার্ট</span>
          <p className="font-mono text-sm font-bold text-violet-400 mt-1">
            {(sessionData?.alerts_level1 || 0) +
              (sessionData?.alerts_level2 || 0) +
              (sessionData?.alerts_level3 || 0)}{' '}
            বার
          </p>
          <span className="text-[10px] text-slate-500 font-mono">
            L1:{sessionData?.alerts_level1 || 0} L2:{sessionData?.alerts_level2 || 0} L3:
            {sessionData?.alerts_level3 || 0}
          </span>
        </div>
      </div>

      {/* Interactive Timeline Strip & Moments */}
      <ChartCard
        title="ইন্টারেক্টিভ সেশন টাইমলাইন ও ইভেন্ট পিন"
        subtitle="প্রতি ১০ সেকেন্ডের বাকেট বিশ্লেষণ, ফোকাস স্ট্রিক এবং অ্যালার্ট হিস্ট্রি"
        infoTooltip="সবুজ = গভীর ফোকাস, সায়ান = পড়ার মোড, হলুদ = অন্যমনস্ক, লাল = তন্দ্রাচ্ছন্ন/ঘুম। মার্কারগুলোতে মাউস রেখে নির্দিষ্ট মুহূর্তের বিবরণ দেখুন।"
      >
        <SessionTimelineStrip
          segments={timelineData.segments || []}
          events={timelineData.events || []}
          moments={timelineData.moments}
          durationSeconds={durationSec}
        />
      </ChartCard>

      {/* Events Log List & Notes Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Events History */}
        <div className="lg:col-span-6">
          <ChartCard
            title="ডিসক্রিট ইভেন্ট লগ"
            subtitle={`সেশনের মধ্যে মোট ${(timelineData.events || []).length}টি বিশেষ ঘটনা রেকর্ড হয়েছে`}
          >
            <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
              {(timelineData.events || []).length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-500 font-mono">
                  কোনো বিঘ্ন বা অ্যালার্ট ইভেন্ট রেকর্ড হয়নি (শান্ত সেশন!)
                </div>
              ) : (
                timelineData.events.map((evt, idx) => {
                  const m = Math.floor(evt.offset_seconds / 60);
                  const s = evt.offset_seconds % 60;
                  const timeLabel = `${m}m ${s < 10 ? '0' : ''}${s}s`;

                  return (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-cyan-400 text-[11px] font-bold">
                          [{timeLabel}]
                        </span>
                        <span className="text-slate-200 capitalize font-medium">
                          {evt.type.replace(/_/g, ' ')}
                        </span>
                      </div>
                      {evt.payload && (
                        <span className="text-[10px] font-mono text-slate-500 truncate max-w-[150px]">
                          {JSON.stringify(evt.payload)}
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </ChartCard>
        </div>

        {/* Study Notes Editor */}
        <div className="lg:col-span-6">
          <ChartCard
            title="সেশনের ব্যক্তিগত স্টাডি নোট"
            subtitle="এই সেশনে আপনি কী শিখেছেন বা কী নিয়ে পড়াশোনা করেছেন"
          >
            <div className="flex flex-col gap-3">
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="যেমন: গণিত ক্যালকুলাস চ্যাপ্টার ৩ এর অনুশীলন করেছি..."
                rows={4}
                className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-400"
              />

              <div className="flex items-center justify-between">
                {saveSuccess ? (
                  <span className="text-xs font-mono text-emerald-400">
                    ✓ নোট সফলভাবে সংরক্ষিত হয়েছে!
                  </span>
                ) : (
                  <span />
                )}

                <button
                  onClick={handleSaveNotes}
                  disabled={isSavingNotes}
                  className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs font-mono shadow-lg shadow-cyan-500/20 transition disabled:opacity-50"
                >
                  {isSavingNotes ? 'সংরক্ষণ হচ্ছে...' : 'নোট সেভ করুন'}
                </button>
              </div>
            </div>
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
