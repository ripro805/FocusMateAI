import React from 'react';
import { motion } from 'framer-motion';

function formatDuration(totalSec = 0, lang = 'bn') {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  if (lang === 'bn') {
    if (m >= 60) {
      const h = Math.floor(m / 60);
      return `${h} ঘণ্টা ${m % 60} মিনিট`;
    }
    return `${m} মিনিট ${s} সেকেন্ড`;
  }
  if (m >= 60) {
    const h = Math.floor(m / 60);
    return `${h}h ${m % 60}m`;
  }
  return `${m}m ${s}s`;
}

export function PhoneCard({ phoneData = null, lang = 'bn' }) {
  const t = {
    bn: {
      title: 'ফোন ব্যবহার বিশ্লেষণ',
      totalTime: 'মোট ফোন ব্যবহারের সময়',
      freeSessions: 'ফোনমুক্ত সেশন',
      phoneRate: 'বিঘ্নিত সময়ের মধ্যে ফোনের হার',
      emptyTitle: 'কোনো ফোন ব্যবহারের তথ্য নেই',
      emptyDesc: 'সেটিংস থেকে ফোন ডিটেকশন চালু করে পড়ার সময় ফোন দূরে রাখার অভ্যাস গড়ুন।',
      disclaimer: '💡 এটি ক্যামেরায় দৃষ্ট বস্তুর সম্ভাব্য শনাক্তকরণ ("ফোনের মতো দেখাচ্ছে")। কোনো ছবি সংরক্ষণ করা হয় না।',
    },
    en: {
      title: 'Phone Usage Analytics',
      totalTime: 'Total Phone Time',
      freeSessions: 'Phone-Free Sessions',
      phoneRate: 'Share of Distraction',
      emptyTitle: 'No Phone Detection Data',
      emptyDesc: 'Enable Phone Detection in Settings to track and minimize phone distractions during study.',
      disclaimer: '💡 Based on camera view probability ("looks like a phone"). No images or video are stored.',
    },
  }[lang] || {};

  if (!phoneData || !phoneData.has_data) {
    return (
      <div className="rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-5 text-center">
        <div className="w-12 h-12 mx-auto rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-xl mb-3">
          📱
        </div>
        <h4 className="text-sm font-semibold text-slate-200">{t.emptyTitle}</h4>
        <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">{t.emptyDesc}</p>
      </div>
    );
  }

  const { total_phone_seconds = 0, phone_free_sessions = 0, avg_phone_rate_pct = 0 } = phoneData;

  return (
    <div className="rounded-2xl border border-amber-500/20 bg-slate-900/70 backdrop-blur-xl p-5 relative overflow-hidden shadow-lg shadow-amber-950/20">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-xl">📱</span>
          <h3 className="text-sm font-bold text-white font-mono tracking-wide">{t.title}</h3>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 my-3">
        {/* Total Time */}
        <div className="bg-slate-800/50 border border-white/5 rounded-xl p-3">
          <p className="text-[11px] text-slate-400 font-medium">{t.totalTime}</p>
          <p className="text-lg font-bold text-amber-400 font-mono mt-1">
            {formatDuration(total_phone_seconds, lang)}
          </p>
        </div>

        {/* Free Sessions */}
        <div className="bg-slate-800/50 border border-white/5 rounded-xl p-3">
          <p className="text-[11px] text-slate-400 font-medium">{t.freeSessions}</p>
          <p className="text-lg font-bold text-emerald-400 font-mono mt-1">
            {phone_free_sessions}
          </p>
        </div>

        {/* Share of distraction */}
        <div className="bg-slate-800/50 border border-white/5 rounded-xl p-3">
          <p className="text-[11px] text-slate-400 font-medium">{t.phoneRate}</p>
          <p className="text-lg font-bold text-amber-300 font-mono mt-1">
            {avg_phone_rate_pct}%
          </p>
        </div>
      </div>

      <p className="text-[10px] text-slate-400 border-t border-white/5 pt-2 mt-2 leading-relaxed">
        {t.disclaimer}
      </p>
    </div>
  );
}

export default PhoneCard;
