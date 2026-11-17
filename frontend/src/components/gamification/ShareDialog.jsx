/**
 * FocusMate AI - Share Card Dialog Component
 * Modal with live canvas preview, format & period toggles, and Web Share / Download options.
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { renderShareCardCanvas, shareOrDownloadCard } from '../../lib/shareCard.js';

export default function ShareDialog({
  isOpen = false,
  onClose,
  initialData = {},
  language = 'bn',
}) {
  const [format, setFormat] = useState('square'); // 'square' | 'story'
  const [period, setPeriod] = useState(initialData.period || 'session');
  const [includeName, setIncludeName] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);

  const canvasRef = useRef(null);

  const cardParams = {
    format,
    period,
    focusScore: initialData.focusScore ?? 88,
    totalSeconds: initialData.durationSeconds ?? 3600,
    streak: initialData.streak ?? 1,
    level: initialData.level ?? 1,
    topBadge: initialData.topBadge || 'DEEP_FOCUS',
    studentName: initialData.studentName || 'Learner',
    includeName,
    language,
  };

  useEffect(() => {
    if (!isOpen) return;

    let isCancelled = false;
    async function updatePreview() {
      setIsGenerating(true);
      try {
        const canvas = await renderShareCardCanvas(cardParams);
        if (!isCancelled) {
          setPreviewUrl(canvas.toDataURL('image/png'));
        }
      } catch (err) {
        console.warn('[ShareDialog] Canvas preview render error:', err);
      } finally {
        if (!isCancelled) setIsGenerating(false);
      }
    }

    updatePreview();
    return () => {
      isCancelled = true;
    };
  }, [isOpen, format, period, includeName, cardParams.focusScore, cardParams.totalSeconds, cardParams.streak, cardParams.level]);

  if (!isOpen) return null;

  const handleAction = async () => {
    await shareOrDownloadCard(cardParams);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-xl rounded-3xl border border-cyan-500/30 bg-slate-900/95 p-6 shadow-2xl flex flex-col gap-5 text-slate-100 my-6"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xl">🎨</span>
            <h3 className="text-base font-mono font-bold text-white uppercase tracking-wider">
              {language === 'bn' ? 'স্টাডি কার্ড শেয়ার করুন' : 'Share Study Card'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-400 hover:text-white"
          >
            ✕
          </button>
        </div>

        {/* Format & Period Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
          <div className="flex flex-col gap-1.5">
            <label className="text-slate-400">কার্ড ফরম্যাট (Aspect Ratio)</label>
            <div className="flex rounded-xl bg-slate-950 p-1 border border-slate-800">
              <button
                onClick={() => setFormat('square')}
                className={`flex-1 py-1.5 rounded-lg text-center font-medium transition-all ${
                  format === 'square'
                    ? 'bg-cyan-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Square (1:1)
              </button>
              <button
                onClick={() => setFormat('story')}
                className={`flex-1 py-1.5 rounded-lg text-center font-medium transition-all ${
                  format === 'story'
                    ? 'bg-cyan-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Story (9:16)
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-slate-400">নাম দেখান (Privacy)</label>
            <label className="flex items-center gap-2 py-2 px-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={includeName}
                onChange={(e) => setIncludeName(e.target.checked)}
                className="w-4 h-4 rounded text-cyan-500 bg-slate-900 border-slate-700"
              />
              <span className="text-slate-300">কার্ডে আমার নাম যুক্ত করুন</span>
            </label>
          </div>
        </div>

        {/* Preview Container */}
        <div className="relative rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-center p-4 min-h-[260px] max-h-[380px] overflow-hidden">
          {isGenerating ? (
            <div className="flex flex-col items-center gap-2 text-xs font-mono text-cyan-400">
              <div className="w-8 h-8 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
              <span>কার্ড রেন্ডার হচ্ছে...</span>
            </div>
          ) : previewUrl ? (
            <img
              src={previewUrl}
              alt="Share Card Preview"
              className="max-h-[340px] rounded-xl object-contain shadow-2xl border border-slate-800"
            />
          ) : (
            <span className="text-xs font-mono text-slate-500">Preview Error</span>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800">
          <span className="text-[11px] font-mono text-slate-400 hidden sm:inline">
            🛡️ Zero biometric or camera data is exported
          </span>
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-mono text-slate-400 hover:text-slate-200"
            >
              বন্ধ করুন
            </button>
            <button
              onClick={handleAction}
              className="flex-1 sm:flex-none px-6 py-2.5 rounded-xl text-xs font-mono font-bold bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 hover:brightness-110 shadow-lg shadow-cyan-500/25 transition-all flex items-center justify-center gap-1.5"
            >
              <span>📥</span> ডাউনলোড / শেয়ার করুন
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
