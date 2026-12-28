/**
 * FocusMate AI - CameraHUD Component (Module 2 Updated)
 * Futuristic sci-fi camera HUD with corner brackets, scanning laser line,
 * live MediaPipe mesh overlay, HUD telemetry chips, and privacy blackout mode.
 * 
 * Module 2 additions:
 * - Reading / Writing Mode Active HUD indicator
 * - Live Gaze Radar HUD chip
 * - Mouth / Yawn telemetry
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GazeIndicator } from './GazeIndicator';
import { PhoneChip } from './phone/PhoneChip';
import { PhoneBoundingBox } from './phone/PhoneBoundingBox';
import { useI18n } from '../i18n/I18nContext';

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
  isReadingMode = false,
  relativePitch = 0,
  mar = 0,
  gaze = null,
  isYawning = false,
  phoneState = 'none',
  phoneConfidence = 0,
  phoneTracks = [],
  lang,
}) {
  const { locale } = useI18n();
  const activeLang = lang || locale || 'bn';
  const isBn = activeLang === 'bn';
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
            <p className="text-xs font-mono tracking-widest text-cyan-400/80 uppercase">
              {isBn ? 'প্রাইভেসি মোড সক্রিয়' : 'Privacy Mode Active'}
            </p>
            <p className="text-[11px] text-slate-400">
              {isBn ? 'ভিডিও লুকানো • শুধু ফেস মেশ প্রসেস হচ্ছে' : 'Video hidden • Only landmark mesh is processed'}
            </p>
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

      {/* Phone Bounding Box Overlay */}
      {isActive && <PhoneBoundingBox tracks={phoneTracks} privacyMode={privacyMode} />}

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
            {isBn ? 'ক্যামেরা ফিড স্ট্যান্ডবাই' : 'CAMERA FEED STANDBY'}
          </h3>
          <p className="text-xs text-slate-400 max-w-xs mb-4">
            {isBn ? (
              <>
                লোকাল ফেস মেশ ট্র্যাকিং ও রিয়েল-টাইম ফোকাস বিশ্লেষণ শুরু করতে{' '}
                <span className="text-cyan-400 font-medium">"সেশন শুরু করুন"</span>-এ ক্লিক করুন।
              </>
            ) : (
              <>
                Click <span className="text-cyan-400 font-medium">"Start Session"</span> to activate local face mesh tracking and real-time focus analysis.
              </>
            )}
          </p>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700 text-[11px] font-mono text-slate-300">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            {isModelReady
              ? isBn
                ? 'এআই ভিশন মডেল প্রস্তুত'
                : 'MediaPipe FaceLandmarker Ready'
              : isBn
              ? 'এআই ভিশন মডেল লোড হচ্ছে...'
              : 'Loading Neural Vision Model...'}
          </div>
        </div>
      )}

      {/* Floating HUD Telemetry Readouts (Normal Left-to-Right orientation) */}
      {isActive && (
        <div className="absolute inset-0 z-30 pointer-events-none p-4 sm:p-5 flex flex-col justify-between">
          {/* Top Row Telemetry */}
          <div className="flex items-start justify-between gap-2">
            {/* Live Facial Orientation Badges */}
            <div className="flex flex-col gap-1.5 bg-navy-950/85 backdrop-blur-md px-3 py-2 rounded-lg border border-cyan-500/30 font-mono text-xs shadow-lg">
              <div className="flex items-center justify-between gap-3 text-cyan-300 font-semibold">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                  <span>
                    {isBn
                      ? `ফেস মেশ: ${faceFound ? 'লকড' : 'খুঁজছে'}`
                      : `HUD MESH: ${faceFound ? 'LOCKED' : 'TRACKING'}`}
                  </span>
                </div>
                {isYawning && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-500/30 border border-amber-400 text-amber-300 text-[10px]">
                    {isBn ? 'হাই তোলা' : 'YAWNING'}
                  </span>
                )}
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
            <div className="flex flex-col items-end gap-1.5">
              <AnimatePresence>
                {/* Module 2: Reading / Writing Mode Active Indicator */}
                {isReadingMode && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-cyan-500/20 border border-cyan-400/50 backdrop-blur-md text-cyan-300 font-mono text-[11px] shadow-lg shadow-cyan-950/40"
                  >
                    <svg className="w-3.5 h-3.5 text-cyan-300 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                    <span>
                      {isBn ? 'রিডিং মোড' : 'READING MODE'} ({relativePitch > 0 ? `+${relativePitch}°` : `${relativePitch}°`})
                    </span>
                  </motion.div>
                )}

                {/* Face Not Detected Warning */}
                {!faceFound && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/20 border border-amber-500/50 backdrop-blur-md text-amber-300 font-mono text-xs shadow-lg shadow-amber-950/40"
                  >
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                    <span>{isBn ? 'মুখ শনাক্ত হয়নি' : 'Face Not Detected'}</span>
                  </motion.div>
                )}

                {/* Low Light Warning */}
                {isLowLight && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-yellow-500/20 border border-yellow-500/50 backdrop-blur-md text-yellow-300 font-mono text-xs shadow-lg shadow-yellow-950/40"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                    <span>{isBn ? 'কম আলোর পরিবেশ' : 'Low Light Environment'}</span>
                  </motion.div>
                )}

                {/* Phone Detection Chip */}
                <PhoneChip state={phoneState} confidence={phoneConfidence} isPrivacyMode={privacyMode} lang={activeLang} />
              </AnimatePresence>
            </div>
          </div>

          {/* Bottom Row HUD telemetry & Gaze preview chip */}
          <div className="flex items-end justify-between">
            <div className="hidden sm:flex items-center gap-2 bg-navy-950/80 backdrop-blur-md px-2.5 py-1 rounded border border-cyan-500/20 text-[10px] font-mono text-slate-400">
              <span>
                {isBn
                  ? `দৃষ্টি: ${gaze?.isLookingAtScreen ? 'স্ক্রিনে মনোযোগী' : 'দূরে তাকানো'}`
                  : `IRIS GAZE: ${gaze?.isLookingAtScreen ? 'FOCUSED ON SCREEN' : 'LOOKING AWAY'}`}
              </span>
            </div>

            <div className="bg-navy-950/80 backdrop-blur-md px-2.5 py-1 rounded border border-cyan-500/20 text-[10px] font-mono text-cyan-400">
              {isBn ? '১০০% লোকাল প্রাইভেসি' : 'LOCAL PRIVACY ENCLAVE'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
