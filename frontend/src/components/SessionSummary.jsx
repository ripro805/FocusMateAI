import React, { useState } from 'react';
import { motion } from 'framer-motion';
import Confetti from './gamification/Confetti.jsx';
import LevelBadge from './gamification/LevelBadge.jsx';
import DebriefCard from './coach/DebriefCard.jsx';

function formatDuration(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s < 10 ? '0' : ''}${s}s`;
}

export default function SessionSummary({ sessionData, onClose, onSaveNotes, onOpenShareCard }) {
  if (!sessionData) return null;

  const {
    duration_seconds = 0,
    focused_seconds = 0,
    reading_seconds = 0,
    distracted_seconds = 0,
    drowsy_seconds = 0,
    away_seconds = 0,
    longest_focus_streak_seconds = 0,
    blink_count = 0,
    yawn_count = 0,
    microsleep_count = 0,
    avg_perclos = 0,
    max_perclos = 0,
    alerts_level1 = 0,
    alerts_level2 = 0,
    alerts_level3 = 0,
    timeline = '',
    notes: initialNotes = '',
    subject,
    isGuest = false,
    rewards = null,
  } = sessionData;

  const [notes, setNotes] = useState(initialNotes);
  const [isSaved, setIsSaved] = useState(false);

  const xpEarned = rewards?.xp_earned ?? rewards?.xpEarned ?? 0;
  const leveledUp = rewards?.leveled_up ?? rewards?.leveledUp ?? false;
  const newLevel = rewards?.new_level ?? rewards?.newLevel;
  const newBadges = rewards?.new_badges ?? rewards?.newBadges ?? [];
  const isCapped = rewards?.capped ?? false;

  // Focus score calculation
  const focusScore =
    duration_seconds > 0
      ? Math.min(100, Math.round(((focused_seconds + reading_seconds) / duration_seconds) * 1000) / 10)
      : 0;

  const handleNotesSubmit = (e) => {
    e.preventDefault();
    if (onSaveNotes) {
      onSaveNotes(notes);
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 2000);
    }
  };

  // Color mapper for timeline characters
  const charColors = {
    F: 'bg-emerald-400',
    R: 'bg-blue-400',
    D: 'bg-amber-400',
    Z: 'bg-rose-500',
    A: 'bg-slate-600',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      {/* Confetti if XP earned or level up or badge unlocked */}
      {(xpEarned > 0 || leveledUp || newBadges.length > 0) && (
        <Confetti durationMs={3500} particleCount={80} />
      )}

      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 15 }}
        className="w-full max-w-2xl rounded-3xl border border-cyan-500/30 bg-slate-900/95 p-6 md:p-8 shadow-2xl shadow-cyan-950/50 text-slate-100 my-8"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div>
            <span className="text-xs uppercase tracking-widest text-cyan-400 font-semibold">
              সেশন রিপোর্ট • SESSION SUMMARY
            </span>
            <h2 className="text-xl md:text-2xl font-black text-white mt-0.5">
              অভিনন্দন! আপনার পড়াশোনা শেষ হয়েছে 🎉
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 hover:text-white transition"
          >
            ✕
          </button>
        </div>

        {/* Gamification Rewards Banner */}
        {rewards && xpEarned > 0 && (
          <div className="mt-4 p-4 rounded-2xl bg-gradient-to-r from-cyan-950/60 via-slate-900 to-teal-950/60 border border-cyan-500/30 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
            <div className="flex items-center gap-3">
              <span className="text-3xl">⭐</span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-mono font-bold text-cyan-300">
                    +{xpEarned} XP অর্জিত হয়েছে!
                  </span>
                  {isCapped && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-500/30">
                      দৈনিক ক্যাপ পূরণ
                    </span>
                  )}
                </div>
                {leveledUp && newLevel && (
                  <div className="text-xs font-mono text-amber-300 font-bold mt-0.5">
                    🎉 LEVEL UP! নতুন লেভেল {newLevel} আনলকড!
                  </div>
                )}
              </div>
            </div>

            {newBadges.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {newBadges.map((b) => (
                  <span
                    key={b.code}
                    className="px-2.5 py-1 rounded-xl bg-amber-500/20 text-amber-200 border border-amber-400/30 text-xs font-mono font-bold"
                  >
                    🏆 {b.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Hero Score & Time Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          {/* Focus Score Radial */}
          <div className="flex flex-col items-center justify-center p-5 rounded-2xl bg-slate-950/60 border border-cyan-500/20 text-center">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              ফোকাস স্কোর
            </div>
            <div className="text-4xl font-black tracking-tight bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400 bg-clip-text text-transparent">
              {focusScore}%
            </div>
            <div className="mt-2 text-[11px] px-2.5 py-0.5 rounded-full bg-cyan-950 border border-cyan-500/40 text-cyan-300 font-medium">
              {focusScore >= 80 ? 'অসাধারণ মনোযোগ 🔥' : focusScore >= 50 ? 'ভালো ফোকাস 👍' : 'বিশ্রাম প্রয়োজন 💤'}
            </div>
          </div>

          {/* Duration & Longest Streak */}
          <div className="flex flex-col justify-between p-5 rounded-2xl bg-slate-950/60 border border-slate-800">
            <div>
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                মোট পড়ার সময়
              </div>
              <div className="text-2xl font-bold text-white mt-1">
                {formatDuration(duration_seconds)}
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-800/80">
              <div className="text-xs text-slate-400">সর্বোচ্চ একটানা ফোকাস</div>
              <div className="text-lg font-bold text-emerald-400">
                {formatDuration(longest_focus_streak_seconds)}
              </div>
            </div>
          </div>

          {/* Subject & Sync Info */}
          <div className="flex flex-col justify-between p-5 rounded-2xl bg-slate-950/60 border border-slate-800">
            <div>
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                পড়ার বিষয়
              </div>
              <div className="text-base font-semibold text-white mt-1 flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: subject?.color || '#3B82F6' }}
                />
                <span className="truncate">{subject?.name || 'সাধারণ স্টাডি'}</span>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-800/80">
              <div className="text-xs text-slate-400">স্ট্যাটাস</div>
              <div className="text-xs font-semibold text-cyan-400 mt-0.5 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-cyan-400" />
                <span>{isGuest ? 'গেস্ট স্টোরেজে সংরক্ষিত' : 'ক্লাউড সিঙ্কে সংরক্ষিত'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Time Breakdown Bar */}
        <div className="mt-6 p-4 rounded-2xl bg-slate-950/70 border border-slate-800">
          <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
            সময়ের বিভাজন
          </div>

          {/* Segmented bar */}
          <div className="w-full h-3 rounded-full overflow-hidden flex bg-slate-800">
            {duration_seconds > 0 && (
              <>
                <div
                  style={{ width: `${(focused_seconds / duration_seconds) * 100}%` }}
                  className="bg-emerald-400"
                  title={`Focused: ${formatDuration(focused_seconds)}`}
                />
                <div
                  style={{ width: `${(reading_seconds / duration_seconds) * 100}%` }}
                  className="bg-blue-400"
                  title={`Reading: ${formatDuration(reading_seconds)}`}
                />
                <div
                  style={{ width: `${(distracted_seconds / duration_seconds) * 100}%` }}
                  className="bg-amber-400"
                  title={`Distracted: ${formatDuration(distracted_seconds)}`}
                />
                <div
                  style={{ width: `${(drowsy_seconds / duration_seconds) * 100}%` }}
                  className="bg-rose-500"
                  title={`Drowsy: ${formatDuration(drowsy_seconds)}`}
                />
                <div
                  style={{ width: `${(away_seconds / duration_seconds) * 100}%` }}
                  className="bg-slate-600"
                  title={`Away: ${formatDuration(away_seconds)}`}
                />
              </>
            )}
          </div>

          {/* Time Legend Chips */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-3 text-xs">
            <div className="flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              <span>ফোকাস: <b>{formatDuration(focused_seconds)}</b></span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-400" />
              <span>রিডিং: <b>{formatDuration(reading_seconds)}</b></span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <span>অন্যমনস্ক: <b>{formatDuration(distracted_seconds)}</b></span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span>ঘুমঘুম ভাব: <b>{formatDuration(drowsy_seconds)}</b></span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-600" />
              <span>অনুপস্থিত: <b>{formatDuration(away_seconds)}</b></span>
            </div>
          </div>
        </div>

        {/* Timeline Visualization */}
        {timeline && (
          <div className="mt-4 p-4 rounded-2xl bg-slate-950/70 border border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                টাইমলাইন (প্রতি ১০ সেকেন্ড)
              </div>
              <div className="text-[11px] text-slate-500">
                {timeline.length} টি বাকেট
              </div>
            </div>
            <div className="flex flex-wrap gap-1 p-2 bg-slate-900 rounded-xl max-h-24 overflow-y-auto">
              {Array.from(timeline).map((char, idx) => (
                <div
                  key={idx}
                  title={`Bucket ${idx + 1} (10s): ${char}`}
                  className={`w-3.5 h-3.5 rounded-sm ${charColors[char] || 'bg-slate-700'}`}
                />
              ))}
            </div>
          </div>
        )}

        {/* Attention Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4">
          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-center">
            <div className="text-xs text-slate-400">পলক (Blinks)</div>
            <div className="text-lg font-bold text-white mt-0.5">{blink_count}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-center">
            <div className="text-xs text-slate-400">হাই তোলা (Yawns)</div>
            <div className="text-lg font-bold text-amber-400 mt-0.5">{yawn_count}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-center">
            <div className="text-xs text-slate-400">মাইক্রোস্লিপ</div>
            <div className="text-lg font-bold text-rose-400 mt-0.5">{microsleep_count}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-center">
            <div className="text-xs text-slate-400">সর্বোচ্চ PERCLOS</div>
            <div className="text-lg font-bold text-cyan-400 mt-0.5">
              {(max_perclos * 100).toFixed(1)}%
            </div>
          </div>
        </div>

        {/* Module 7 AI Coach Debrief (for sessions >= 10m) */}
        {!isGuest && (
          <div className="mt-4">
            <DebriefCard
              sessionId={sessionData.id || sessionData.client_id}
              durationSeconds={duration_seconds}
            />
          </div>
        )}

        {/* Notes form */}
        <form onSubmit={handleNotesSubmit} className="mt-4">
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-slate-300">
              সেশন নোট (ঐচ্ছিক):
            </label>
            {isSaved && <span className="text-xs text-emerald-400">সংরক্ষিত হয়েছে!</span>}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={500}
              placeholder="আজ কী কী টপিক পড়া হলো?..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition"
            >
              নোট সেভ করুন
            </button>
          </div>
        </form>

        {/* Action Button */}
        <div className="mt-6 flex items-center justify-between gap-3">
          {onOpenShareCard && (
            <button
              type="button"
              onClick={onOpenShareCard}
              className="px-4 py-2.5 rounded-xl border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/10 font-bold text-xs font-mono transition flex items-center gap-1.5"
            >
              <span>🎨</span> স্টাডি কার্ড শেয়ার করুন
            </button>
          )}
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-bold text-sm shadow-lg shadow-cyan-500/25 hover:brightness-110 active:scale-[0.98] transition ml-auto"
          >
            সম্পন্ন করুন (Done)
          </button>
        </div>
      </motion.div>
    </div>
  );
}
