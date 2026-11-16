/**
 * FocusMate AI - DebugPanel Component (Module 2)
 * Live telemetry HUD inspector toggled with 'D' key.
 * Shows all internal engine math, raw vs compensated values,
 * PERCLOS, gaze, yawning, and exportable JSON snapshot.
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export function DebugPanel({
  isOpen,
  onClose,
  engineState = {},
  calibrationProfile = null,
  activeSettings = {},
  fps = 0,
}) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopySnapshot = async () => {
    const snapshot = {
      timestamp: new Date().toISOString(),
      engineState: {
        state: engineState.state,
        focusScore: engineState.focusScore,
        rawEAR: engineState.rawEAR,
        smoothedEAR: engineState.smoothedEAR,
        earThreshold: engineState.earThreshold,
        rawMAR: engineState.rawMAR,
        mar: engineState.mar,
        rawYaw: engineState.rawYaw,
        smoothedYaw: engineState.smoothedYaw,
        rawPitch: engineState.rawPitch,
        smoothedPitch: engineState.smoothedPitch,
        relativePitch: engineState.relativePitch,
        pitchVelocity: engineState.pitchVelocity,
        isReadingMode: engineState.isReadingMode,
        perclos: engineState.perclos,
        perclosLevel: engineState.perclosLevel,
        blinkRate: engineState.blinkRate,
        avgBlinkDurationMs: engineState.avgBlinkDurationMs,
        microsleepDetected: engineState.microsleepDetected,
        yawnCount10m: engineState.yawnCount10m,
        isYawning: engineState.isYawning,
        gaze: engineState.gaze,
        reasons: engineState.reasons,
        fatigueLevel: engineState.fatigueLevel,
      },
      calibration: calibrationProfile ? {
        calibratedAt: calibrationProfile.calibratedAt,
        openEAR: calibrationProfile.openEAR,
        closedEAR: calibrationProfile.closedEAR,
        earThreshold: calibrationProfile.earThreshold,
        neutralYaw: calibrationProfile.neutralYaw,
        neutralPitch: calibrationProfile.neutralPitch,
        neutralMAR: calibrationProfile.neutralMAR,
        yawnThreshold: calibrationProfile.yawnThreshold,
        screenBounds: calibrationProfile.screenBounds,
      } : 'USING_DEFAULTS',
      settings: activeSettings,
      fps,
    };

    try {
      await navigator.clipboard.writeText(JSON.stringify(snapshot, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.warn('Clipboard write failed:', err);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="fixed bottom-6 right-6 z-50 w-96 max-h-[85vh] bg-[#060a16]/95 border border-cyan-500/40 rounded-2xl shadow-2xl backdrop-blur-xl flex flex-col overflow-hidden text-xs font-mono text-slate-300"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-3.5 border-b border-cyan-500/25 bg-navy-950/70">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            <span className="font-heading font-bold text-white tracking-wider text-sm">
              ENGINE TELEMETRY [D]
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-[10px] text-cyan-300">
              {fps} FPS
            </span>
            <button
              onClick={onClose}
              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Scrollable Metrics Body */}
        <div className="p-4 flex flex-col gap-3 overflow-y-auto flex-1">
          {/* Status & Reasons */}
          <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 flex flex-col gap-1">
            <div className="flex justify-between items-center">
              <span className="text-slate-400 uppercase text-[10px]">State</span>
              <span className="text-white font-bold uppercase">{engineState.state || 'IDLE'}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400 uppercase text-[10px]">Primary Reasons</span>
              <span className="text-amber-400 font-semibold truncate max-w-[200px]">
                {engineState.reasons && engineState.reasons.length > 0
                  ? engineState.reasons.join(', ')
                  : 'none (focused)'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400 uppercase text-[10px]">Fatigue Level</span>
              <span className="text-cyan-300 font-semibold">
                Level {engineState.fatigueLevel ?? 0} / 3
              </span>
            </div>
          </div>

          {/* Eyes & EAR */}
          <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 flex flex-col gap-1">
            <span className="text-[10px] uppercase font-bold text-cyan-400">Eye Metrics & EAR</span>
            <div className="flex justify-between">
              <span className="text-slate-400">Smoothed EAR:</span>
              <span className="text-emerald-400 font-bold">{engineState.smoothedEAR?.toFixed(3) ?? '0.000'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">EAR Threshold:</span>
              <span className="text-slate-200">{engineState.earThreshold?.toFixed(3) ?? '0.200'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">PERCLOS (60s):</span>
              <span className="text-cyan-300 font-bold">{engineState.perclos?.toFixed(1) ?? '0.0'}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Blinks & Rate:</span>
              <span className="text-slate-200">
                {engineState.blinkCount ?? 0} blinks • {engineState.blinkRate ?? 0}/min
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Avg Blink Duration:</span>
              <span className="text-slate-200">{Math.round(engineState.avgBlinkDurationMs ?? 0)} ms</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Microsleep:</span>
              <span className={engineState.microsleepDetected ? 'text-rose-400 font-bold' : 'text-emerald-400'}>
                {engineState.microsleepDetected ? 'ACTIVE (>1.0s)' : 'NO'}
              </span>
            </div>
          </div>

          {/* Mouth & Yawns */}
          <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 flex flex-col gap-1">
            <span className="text-[10px] uppercase font-bold text-cyan-400">Mouth & Yawn</span>
            <div className="flex justify-between">
              <span className="text-slate-400">MAR:</span>
              <span className="text-slate-200 font-bold">{engineState.mar?.toFixed(3) ?? '0.000'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Yawn Status:</span>
              <span className={engineState.isYawning ? 'text-amber-400 font-bold' : 'text-slate-400'}>
                {engineState.isYawning ? 'YAWN IN PROGRESS' : 'IDLE'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Yawns (10 min):</span>
              <span className="text-slate-200 font-bold">{engineState.yawnCount10m ?? 0}</span>
            </div>
          </div>

          {/* Head Pose & Reading Mode */}
          <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 flex flex-col gap-1">
            <span className="text-[10px] uppercase font-bold text-cyan-400">Head Pose & Reading</span>
            <div className="flex justify-between">
              <span className="text-slate-400">Yaw / Pitch:</span>
              <span className="text-slate-200">
                {engineState.smoothedYaw?.toFixed(1) ?? 0}° / {engineState.smoothedPitch?.toFixed(1) ?? 0}°
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Relative Pitch:</span>
              <span className="text-slate-200">{engineState.relativePitch?.toFixed(1) ?? 0}°</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Pitch Velocity:</span>
              <span className="text-slate-200">{engineState.pitchVelocity?.toFixed(1) ?? 0}°/s</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Reading Mode:</span>
              <span className={engineState.isReadingMode ? 'text-cyan-300 font-bold' : 'text-slate-400'}>
                {engineState.isReadingMode ? 'ACTIVE (Compensated EAR)' : 'INACTIVE'}
              </span>
            </div>
          </div>

          {/* Gaze Coordinates */}
          <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 flex flex-col gap-1">
            <span className="text-[10px] uppercase font-bold text-cyan-400">Gaze Tracking</span>
            <div className="flex justify-between">
              <span className="text-slate-400">Iris Ratio (H / V):</span>
              <span className="text-slate-200">
                {engineState.gaze?.horizontal?.toFixed(2) ?? '0.50'} / {engineState.gaze?.vertical?.toFixed(2) ?? '0.50'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Looking at Screen:</span>
              <span className={engineState.gaze?.isLookingAtScreen ? 'text-emerald-400' : 'text-amber-400'}>
                {engineState.gaze?.isLookingAtScreen ? 'YES' : 'AWAY'}
              </span>
            </div>
          </div>

          {/* Calibration Profile Info */}
          <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 flex flex-col gap-1">
            <span className="text-[10px] uppercase font-bold text-cyan-400">Calibration Profile</span>
            <div className="flex justify-between">
              <span className="text-slate-400">Status:</span>
              <span className={calibrationProfile ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                {calibrationProfile ? 'PERSONAL CALIBRATED' : 'DEFAULT HEURISTICS'}
              </span>
            </div>
            {calibrationProfile && (
              <>
                <div className="flex justify-between">
                  <span className="text-slate-400">Open / Closed EAR:</span>
                  <span className="text-slate-200">
                    {calibrationProfile.openEAR?.toFixed(3)} / {calibrationProfile.closedEAR?.toFixed(3)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Neutral Yaw / Pitch:</span>
                  <span className="text-slate-200">
                    {calibrationProfile.neutralYaw?.toFixed(1)}° / {calibrationProfile.neutralPitch?.toFixed(1)}°
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Footer / Copy Button */}
        <div className="p-3 border-t border-cyan-500/25 bg-navy-950/70 flex items-center justify-between">
          <span className="text-[10px] text-slate-500">Press 'D' to toggle</span>
          <button
            onClick={handleCopySnapshot}
            className={`px-3 py-1.5 rounded-lg font-mono text-[11px] font-semibold border transition ${
              copied
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                : 'bg-cyan-500/20 border-cyan-400 text-cyan-300 hover:bg-cyan-500/30'
            }`}
          >
            {copied ? '✓ Snapshot Copied!' : 'Copy Snapshot JSON'}
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
