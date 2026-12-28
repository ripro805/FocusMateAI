/**
 * FocusMate AI - MetricCard & Metrics Grid Components (Module 2 Updated)
 * Neon sci-fi metrics displaying real-time cognitive metrics:
 * Focus Score Circular Gauge, Streak, Blinks & Blink Rate, EAR & Threshold,
 * Yawn Counter (10m), PERCLOS Fatigue Meter, Gaze Radar, Head Pose, and 60-second State Timeline.
 */

import React from 'react';
import { motion } from 'framer-motion';
import { ATTENTION_STATES, EAR_THRESHOLD, YAW_LIMIT, PITCH_LIMIT } from '../lib/constants';
import { FatigueMeter } from './FatigueMeter';
import { GazeIndicator } from './GazeIndicator';
import { useI18n } from '../i18n/I18nContext';

/**
 * Animated SVG Circular Progress Gauge for Focus Score.
 */
export function CircularGauge({ value = 100, size = 110, strokeWidth = 8 }) {
  const { locale } = useI18n();
  const isBn = locale === 'bn';
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedValue = Math.max(0, Math.min(100, Math.round(value)));
  const strokeDashoffset = circumference - (clampedValue / 100) * circumference;

  let gaugeColor = '#34d399'; // Emerald Focus
  if (clampedValue < 60) gaugeColor = '#f43f5e'; // Red
  else if (clampedValue < 80) gaugeColor = '#fbbf24'; // Amber

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg className="w-full h-full -rotate-90" viewBox={`0 0 ${size} ${size}`}>
        {/* Track Circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(34, 211, 238, 0.12)"
          strokeWidth={strokeWidth}
          fill="none"
        />
        {/* Animated Progress Circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={gaugeColor}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="transition-all duration-500 ease-out"
          style={{ filter: `drop-shadow(0 0 6px ${gaugeColor})` }}
        />
      </svg>
      {/* Center Percentage Value */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-heading text-2xl font-bold tracking-tight text-white drop-shadow">
          {clampedValue}%
        </span>
        <span className="text-[10px] font-mono tracking-wider text-slate-400 uppercase">
          {isBn ? 'ফোকাস' : 'Focus'}
        </span>
      </div>
    </div>
  );
}

/**
 * 60-Second Rolling Attention Timeline Bar.
 */
export function StateTimelineBar({ timeline = [] }) {
  const { locale } = useI18n();
  const isBn = locale === 'bn';
  const stateColorMap = {
    [ATTENTION_STATES.IDLE]: 'bg-slate-700/40',
    [ATTENTION_STATES.FOCUSED]: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]',
    [ATTENTION_STATES.DISTRACTED]: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.7)]',
    [ATTENTION_STATES.DROWSY]: 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]',
  };

  return (
    <div className="w-full">
      <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1.5">
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
          {isBn ? 'সেশন টাইমলাইন (শেষ ৬০ সে.)' : 'SESSION TIMELINE (LAST 60s)'}
        </span>
        <div className="flex items-center gap-3 text-[10px]">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-sm bg-emerald-400" /> {isBn ? 'মনোযোগী' : 'Focused'}
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-sm bg-amber-400" /> {isBn ? 'অন্যমনস্ক' : 'Distracted'}
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-sm bg-rose-500" /> {isBn ? 'তন্দ্রাচ্ছন্ন' : 'Drowsy'}
          </span>
        </div>
      </div>

      {/* Segmented Timeline Bar */}
      <div className="h-4 w-full rounded-md bg-navy-950/80 p-0.5 border border-cyan-500/20 flex gap-[2px] overflow-hidden">
        {timeline.map((st, idx) => (
          <div
            key={idx}
            className={`flex-1 h-full rounded-[1px] transition-colors duration-300 ${
              stateColorMap[st] || 'bg-slate-800'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Generic Reusable Neon Metric Card.
 */
export function MetricCard({ title, icon, children, className = '' }) {
  return (
    <div className={`p-4 rounded-xl cyber-glass border border-cyan-500/20 flex flex-col justify-between relative overflow-hidden transition-all duration-300 hover:border-cyan-500/40 ${className}`}>
      {/* Top Header */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-mono tracking-wider text-slate-400 uppercase font-medium">
          {title}
        </span>
        <div className="text-cyan-400/80 w-5 h-5 flex items-center justify-center">
          {icon}
        </div>
      </div>
      {/* Card Content Body */}
      <div className="flex-1 flex flex-col justify-center">
        {children}
      </div>
    </div>
  );
}

/**
 * Formats seconds into human-readable MM:SS or Xs.
 */
function formatDuration(seconds) {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s < 10 ? '0' : ''}${s}s`;
}

/**
 * Master Grid of all telemetry cards for Module 2.
 */
export function MetricsGrid({
  focusScore = 100,
  focusStreak = 0,
  bestFocusStreak = 0,
  blinkCount = 0,
  blinkRate = 0,
  avgBlinkDurationMs = 0,
  smoothedEAR = 0.30,
  earThreshold = EAR_THRESHOLD,
  smoothedYaw = 0,
  smoothedPitch = 0,
  timeline = [],
  totalActiveTime = 0,
  // Module 2 Props:
  perclos = 0,
  microsleepDetected = false,
  yawnCount10m = 0,
  isYawning = false,
  mar = 0,
  gaze = null,
  isReadingMode = false,
}) {
  const { locale } = useI18n();
  const isBn = locale === 'bn';
  const isEyeClosed = smoothedEAR < earThreshold;
  const isYawExceeded = Math.abs(smoothedYaw) > YAW_LIMIT;
  const isPitchExceeded = Math.abs(smoothedPitch) > PITCH_LIMIT;

  return (
    <div className="w-full flex flex-col gap-4">
      {/* Top Grid of 4 Key Core Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* 1. Focus Score Gauge */}
        <MetricCard
          title={isBn ? 'ফোকাস স্কোর' : 'Focus Score'}
          icon={
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          }
        >
          <div className="flex items-center justify-center py-1">
            <CircularGauge value={focusScore} size={92} strokeWidth={7} />
          </div>
        </MetricCard>

        {/* 2. Focus Streak */}
        <MetricCard
          title={isBn ? 'ফোকাস স্ট্রিক' : 'Focus Streak'}
          icon={
            <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.879 16.121A3 3 0 1012.015 11L11 14H9c0 .768.293 1.536.879 2.121z" />
            </svg>
          }
        >
          <div className="my-auto">
            <div className="font-heading text-2xl font-bold text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.5)]">
              {formatDuration(focusStreak)}
            </div>
            <div className="text-[11px] font-mono text-slate-400 mt-1">
              {isBn ? 'সর্বোচ্চ:' : 'Best Streak:'}{' '}
              <span className="text-white font-medium">{formatDuration(bestFocusStreak)}</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              {isBn ? 'মোট:' : 'Total:'} {formatDuration(totalActiveTime)}
            </div>
          </div>
        </MetricCard>

        {/* 3. Eye Aspect Ratio (EAR) */}
        <MetricCard
          title={isBn ? 'চোখের অনুপাত (EAR)' : 'Eye Ratio (EAR)'}
          icon={
            <svg className="w-4 h-4 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          }
        >
          <div className="my-auto">
            <div className="flex items-baseline gap-1.5">
              <span className={`font-heading text-2xl font-bold ${isEyeClosed ? 'text-rose-400' : 'text-cyan-300'}`}>
                {smoothedEAR.toFixed(2)}
              </span>
              <span className="text-[11px] font-mono text-slate-400">/ 0.35</span>
            </div>
            {/* Visual EAR Bar */}
            <div className="w-full bg-slate-800 rounded-full h-2 mt-2 relative overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-150 ${
                  isEyeClosed ? 'bg-rose-500 shadow-[0_0_6px_#f43f5e]' : 'bg-cyan-400'
                }`}
                style={{ width: `${Math.min(100, (smoothedEAR / 0.4) * 100)}%` }}
              />
              {/* Threshold indicator line */}
              <div
                className="absolute top-0 bottom-0 w-[2px] bg-red-400 z-10"
                style={{ left: `${(earThreshold / 0.4) * 100}%` }}
                title={`Threshold: ${earThreshold.toFixed(2)}`}
              />
            </div>
            <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1">
              <span>Limit: &lt; {earThreshold.toFixed(2)}</span>
              <span>{isReadingMode ? 'Compensated' : 'Standard'}</span>
            </div>
          </div>
        </MetricCard>

        {/* 4. Yawn Counter Card */}
        <MetricCard
          title={isBn ? 'হাই কাউন্টার' : 'Yawn Counter'}
          icon={
            <svg className="w-4 h-4 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        >
          <div className="my-auto">
            <div className="flex items-baseline gap-2">
              <span className={`font-heading text-2xl font-bold ${yawnCount10m >= 3 ? 'text-rose-400' : yawnCount10m > 0 ? 'text-amber-400' : 'text-slate-200'}`}>
                {yawnCount10m}
              </span>
              <span className="text-[11px] font-mono text-slate-400">{isBn ? 'হাই / ১০ মি.' : 'yawns / 10m'}</span>
            </div>
            <div className="text-[11px] font-mono text-slate-400 mt-1">
              MAR: <span className="text-slate-200 font-bold">{mar.toFixed(2)}</span>
              {isYawning && <span className="text-amber-400 ml-1.5 animate-pulse">● {isBn ? 'খোলা' : 'Open'}</span>}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              {yawnCount10m >= 3
                ? isBn ? 'ক্লান্তি সতর্কতা সক্রিয়' : 'Fatigue escalation active'
                : isBn ? 'স্বাভাবিক অবস্থা' : 'Normal drowsiness level'}
            </div>
          </div>
        </MetricCard>
      </div>

      {/* Module 2: Fatigue Meter (PERCLOS 60s) */}
      <FatigueMeter
        perclos={perclos}
        blinkRate={blinkRate}
        avgBlinkDurationMs={avgBlinkDurationMs}
        microsleepDetected={microsleepDetected}
      />

      {/* Middle Grid: Gaze Radar + Head Pose (Yaw & Pitch) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {/* Gaze Radar Visualizer */}
        <GazeIndicator
          horizontal={gaze?.horizontal ?? 0.5}
          vertical={gaze?.vertical ?? 0.5}
          isLookingAtScreen={gaze?.isLookingAtScreen ?? true}
          isDistracted={gaze?.isDistracted ?? false}
        />

        {/* Head Pose Card (Yaw & Pitch) */}
        <MetricCard
          title={isBn ? 'মাথার অবস্থান (Yaw ও Pitch)' : 'Head Orientation (Yaw & Pitch)'}
          icon={
            <svg className="w-4 h-4 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5" />
            </svg>
          }
        >
          <div className="grid grid-cols-2 gap-4 py-1">
            {/* Yaw */}
            <div>
              <div className="flex items-center justify-between text-xs font-mono mb-1">
                <span className="text-slate-300">Yaw:</span>
                <span className={`font-bold ${isYawExceeded ? 'text-amber-400' : 'text-cyan-300'}`}>
                  {smoothedYaw > 0 ? `+${smoothedYaw}° R` : `${smoothedYaw}° L`}
                </span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2 relative overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-150 ${
                    isYawExceeded ? 'bg-amber-400 shadow-[0_0_6px_#fbbf24]' : 'bg-cyan-400'
                  }`}
                  style={{ width: `${Math.min(100, (Math.abs(smoothedYaw) / 45) * 100)}%` }}
                />
              </div>
              <div className="text-[10px] font-mono text-slate-400 mt-1">Limit: ±{YAW_LIMIT}°</div>
            </div>

            {/* Pitch */}
            <div>
              <div className="flex items-center justify-between text-xs font-mono mb-1">
                <span className="text-slate-300">Pitch:</span>
                <span className={`font-bold ${isPitchExceeded ? 'text-amber-400' : 'text-cyan-300'}`}>
                  {smoothedPitch > 0 ? `+${smoothedPitch}° Down` : `${smoothedPitch}° Up`}
                </span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2 relative overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-150 ${
                    isPitchExceeded ? 'bg-amber-400 shadow-[0_0_6px_#fbbf24]' : 'bg-cyan-400'
                  }`}
                  style={{ width: `${Math.min(100, (Math.abs(smoothedPitch) / 45) * 100)}%` }}
                />
              </div>
              <div className="text-[10px] font-mono text-slate-400 mt-1">Limit: ±{PITCH_LIMIT}°</div>
            </div>
          </div>
        </MetricCard>
      </div>

      {/* 60-Second Timeline Card */}
      <div className="p-4 rounded-xl cyber-glass border border-cyan-500/20">
        <StateTimelineBar timeline={timeline} />
      </div>
    </div>
  );
}
