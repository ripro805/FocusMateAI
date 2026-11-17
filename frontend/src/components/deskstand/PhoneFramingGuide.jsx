/**
 * FocusMate AI - Phone Framing Setup Guide
 * Interactive guide helping students align phone on a desk stand for 10 FPS detection.
 */

import React from 'react';
import { useT } from '../../i18n/I18nContext.jsx';

export default function PhoneFramingGuide({ isOpen, onClose }) {
  const t = useT();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-md p-6 rounded-2xl cyber-glass border border-cyan-500/40 bg-slate-900/95 text-slate-100 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
          aria-label={t('common.close')}
        >
          ✕
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xl">
            📐
          </div>
          <div>
            <h3 className="font-heading text-lg font-bold text-white tracking-wide">
              {t('low_power.phone_guide_title')}
            </h3>
            <p className="text-xs text-slate-400">
              {t('low_power.desc')}
            </p>
          </div>
        </div>

        {/* Visual Frame Silhouette */}
        <div className="relative aspect-video rounded-xl bg-slate-950 border border-dashed border-cyan-500/40 flex items-center justify-center overflow-hidden my-4">
          <div className="absolute inset-0 flex items-center justify-center">
            {/* Silhouette oval */}
            <div className="w-28 h-36 rounded-full border-2 border-cyan-400/60 shadow-[0_0_15px_rgba(6,182,212,0.3)] flex flex-col items-center justify-center">
              <span className="text-xs text-cyan-300 font-mono">Face Center</span>
            </div>
          </div>
          <div className="absolute bottom-2 text-[10px] text-slate-500 font-mono">
            480 x 360 @ 10 FPS
          </div>
        </div>

        {/* 3 Step Guidelines */}
        <div className="space-y-2.5 text-xs text-slate-300">
          <div className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-[11px] shrink-0">
              ১
            </span>
            <span>{t('low_power.guide_step_1')}</span>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-[11px] shrink-0">
              ২
            </span>
            <span>{t('low_power.guide_step_2')}</span>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-[11px] shrink-0">
              ৩
            </span>
            <span>{t('low_power.guide_step_3')}</span>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full mt-6 py-2.5 rounded-xl font-heading text-sm font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:brightness-110 shadow-lg shadow-cyan-500/25 transition-all"
        >
          {t('common.confirm')}
        </button>
      </div>
    </div>
  );
}
