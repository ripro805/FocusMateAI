/**
 * FocusMate AI - CameraHUD Component
 * Futuristic sci-fi camera HUD with corner brackets, scanning laser line,
 * live MediaPipe mesh overlay, HUD telemetry chips, and privacy blackout mode.
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export function CameraHUD({
  videoRef,
  canvasRef,
  isActive,
  isModelReady,
  faceFound,
  isLowLight,
  privacyMode,
  smoothedEAR,
  smoothedYaw,
  smoothedPitch,
}) {
  return (
    <div className="relative w-full aspect-[4/3] max-w-[640px] mx-auto rounded-2xl overflow-hidden cyber-glass border border-cyan-500/30 shadow-2xl shadow-cyan-950/50 bg-[#070b18]">
      {/* HUD Corner Brackets */}
      <div className="absolute top-3 left-3 w-6 h-6 border-t-2 border-l-2 border-cyan-400 z-20 pointer-events-none drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
      <div className="absolute top-3 right-3 w-6 h-6 border-t-2 border-r-2 border-cyan-400 z-20 pointer-events-none drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
      <div className="absolute bottom-3 left-3 w-6 h-6 border-b-2 border-l-2 border-cyan-400 z-20 pointer-events-none drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
      <div className="absolute bottom-3 right-3 w-6 h-6 border-b-2 border-r-2 border-cyan-400 z-20 pointer-events-none drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]" />

      {/* Target Crosshairs in Center */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 opacity-25">
        <div className="w-16 h-16 border border-cyan-400/40 rounded-full flex items-center justify-center">
          <div className="w-2 h-2 bg-cyan-400 rounded-full" />
        </div>
      </div>

      {/* WebCam Video Element (Mirrored via scale-x-[-1]) */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        onLoadedMetadata={(e) => {
          e.target.play().catch(() => {});
        }}
        className={`absolute inset-0 w-full h-full object-cover scale-x-[-1] transition-opacity duration-300 ${
          isActive && !privacyMode ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Privacy Mode Dark Background when video is hidden */}
      {isActive && privacyMode && (
        <div className="absolute inset-0 bg-[#060a17] z-0 flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 mx-auto mb-2 rounded-full border border-cyan-500/30 flex items-center justify-center bg-cyan-950/20 text-cyan-400">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
              </svg>
            </div>
            <p className="text-xs font-mono tracking-widest text-cyan-400/80 uppercase">Privacy Mode Active</p>
            <p className="text-[11px] text-slate-400">Video hidden • Only landmark mesh is processed</p>
          </div>
        </div>
      )}

      {/* MediaPipe Mesh Canvas Overlay (Mirrored to align with mirrored webcam) */}
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 w-full h-full object-cover scale-x-[-1] z-10 pointer-events-none ${
          isActive ? 'block' : 'hidden'
        }`}
      />

      {/* Sci-Fi Scanning Laser Line */}
      {isActive && <div className="hud-scanline z-20" />}

      {/* Inactive Idle State Overlay */}
      {!isActive && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-navy-950/85 z-20 p-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mb-4 shadow-[0_0_20px_rgba(34,211,238,0.2)]">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </div>
          <h3 className="font-heading text-lg font-bold text-white tracking-wider mb-1">
            CAMERA FEED STANDBY
          </h3>
          <p className="text-xs text-slate-400 max-w-xs mb-4">
            Click <span className="text-cyan-400 font-medium">"Start Session"</span> to activate local face mesh tracking and real-time focus analysis.
          </p>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700 text-[11px] font-mono text-slate-300">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            {isModelReady ? 'MediaPipe FaceLandmarker Ready' : 'Loading Neural Vision Model...'}
          </div>
        </div>
      )}

      {/* Floating HUD Telemetry Readouts (Normal Left-to-Right orientation) */}
      {isActive && (
        <div className="absolute inset-0 z-30 pointer-events-none p-5 flex flex-col justify-between">
          {/* Top Row Telemetry */}
          <div className="flex items-start justify-between">
            {/* Live Facial Orientation Badges */}
            <div className="flex flex-col gap-1.5 bg-navy-950/80 backdrop-blur-md px-3 py-2 rounded-lg border border-cyan-500/30 font-mono text-xs shadow-lg">
              <div className="flex items-center gap-2 text-cyan-300 font-semibold">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                <span>HUD MESH: {faceFound ? 'LOCKED' : 'TRACKING'}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-[11px] text-slate-300 border-t border-cyan-500/20 pt-1">
                <div>
                  <span className="text-slate-400">EAR: </span>
                  <span className="text-emerald-400 font-bold">{smoothedEAR.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-slate-400">YAW: </span>
                  <span className={Math.abs(smoothedYaw) > 25 ? 'text-amber-400 font-bold' : 'text-cyan-300'}>
                    {smoothedYaw > 0 ? `+${smoothedYaw}°` : `${smoothedYaw}°`}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">PITCH: </span>
                  <span className={Math.abs(smoothedPitch) > 25 ? 'text-amber-400 font-bold' : 'text-cyan-300'}>
                    {smoothedPitch > 0 ? `+${smoothedPitch}°` : `${smoothedPitch}°`}
                  </span>
                </div>
              </div>
            </div>

            {/* Warning Chips & Alerts */}
            <div className="flex flex-col items-end gap-2">
              <AnimatePresence>
                {/* Face Not Detected Warning */}
                {!faceFound && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/20 border border-amber-500/50 backdrop-blur-md text-amber-300 font-mono text-xs shadow-lg shadow-amber-950/40"
                  >
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                    <span>Face Not Detected</span>
                  </motion.div>
                )}

                {/* Low Light Warning */}
                {isLowLight && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/20 border border-amber-500/50 backdrop-blur-md text-amber-300 font-mono text-xs shadow-lg"
                  >
                    <svg className="w-3.5 h-3.5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <span>Low Light Environment</span>
                  </motion.div>
                )}

                {/* Privacy Mode Badge */}
                {privacyMode && (
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-violet-500/20 border border-violet-500/50 backdrop-blur-md text-violet-300 font-mono text-xs">
                    <span className="w-2 h-2 rounded-full bg-violet-400" />
                    <span>Privacy Mode ON</span>
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Bottom HUD Bar */}
          <div className="flex items-center justify-between text-[10px] font-mono text-cyan-400/70 border-t border-cyan-500/20 pt-2 bg-navy-950/60 backdrop-blur-sm px-3 rounded-b-lg">
            <span>RES: 640x480</span>
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              CLIENT-SIDE WASM
            </span>
            <span>VIDEO PRIVACY: 100% LOCAL</span>
          </div>
        </div>
      )}
    </div>
  );
}
