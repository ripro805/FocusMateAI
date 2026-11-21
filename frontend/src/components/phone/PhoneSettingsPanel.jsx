import React, { useState } from 'react';
import { motion } from 'framer-motion';

/**
 * PhoneSettingsPanel
 * Configuration controls for Phone Detection in Settings.
 */
export function PhoneSettingsPanel({
  enabled = false,
  onToggle = () => {},
  sensitivity = 'medium',
  onSensitivityChange = () => {},
  alertsEnabled = true,
  onAlertsToggle = () => {},
  onTestMode = () => {},
  onShowFramingGuide = () => {},
  onReportProblem = () => {},
  lang = 'bn',
}) {
  const [testing, setTesting] = useState(false);

  const t = {
    bn: {
      heading: 'ফোন ডিটেকশন (অন-ডিভাইস)',
      desc: 'ক্যামেরা ভিউতে ফোন ব্যবহার শনাক্ত করে মনোযোগ বজায় রাখতে সহায়তা করে। কোনো ভিডিও বা ছবি কোথাও সংরক্ষিত হয় না।',
      enableLabel: 'ফোন ডিটেকশন চালু রাখুন',
      sensitivityLabel: 'শনাক্তকরণ সংবেদনশীলতা',
      sensLow: 'কম (হালকা)',
      sensMed: 'মাঝারি (প্রস্তাবিত)',
      sensHigh: 'বেশি (কঠোর)',
      alertsLabel: 'ফোন ব্যবহারে এলার্ট দিন',
      testBtn: 'টেস্ট করুন (৩ সেকেন্ড)',
      testingMsg: 'টেস্টিং চলছে...',
      guideBtn: 'ক্যামেরা পজিশন গাইড',
      reportBtn: 'ভুল শনাক্তকরণ রিপোর্ট করুন',
    },
    en: {
      heading: 'Phone Detection (On-Device)',
      desc: 'Recognizes phone use in camera view to help maintain focus. No video or images are stored or transmitted.',
      enableLabel: 'Enable Phone Detection',
      sensitivityLabel: 'Detection Sensitivity',
      sensLow: 'Low (Gentle)',
      sensMed: 'Medium (Recommended)',
      sensHigh: 'High (Strict)',
      alertsLabel: 'Alert on Phone Use',
      testBtn: 'Test It (3 Seconds)',
      testingMsg: 'Testing in progress...',
      guideBtn: 'Framing Guide',
      reportBtn: 'Report False Detection',
    },
  }[lang] || {};

  const handleTest = () => {
    setTesting(true);
    onTestMode();
    setTimeout(() => setTesting(false), 3000);
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-5 space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <span>📱</span>
            <span>{t.heading}</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1 max-w-md">{t.desc}</p>
        </div>

        {/* Master Toggle */}
        <label className="relative inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => onToggle(e.target.checked)}
            className="sr-only peer"
          />
          <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500 shadow-inner"></div>
        </label>
      </div>

      {enabled && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="space-y-4 pt-3 border-t border-white/10"
        >
          {/* Sensitivity Setting */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">
              {t.sensitivityLabel}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: 'low', label: t.sensLow },
                { key: 'medium', label: t.sensMed },
                { key: 'high', label: t.sensHigh },
              ].map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => onSensitivityChange(key)}
                  className={`py-2 px-3 rounded-xl text-xs font-medium border transition-all ${
                    sensitivity === key
                      ? 'border-amber-400/80 bg-amber-500/20 text-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.2)]'
                      : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Alert Toggle */}
          <div className="flex items-center justify-between py-1">
            <span className="text-xs text-slate-300 font-medium">{t.alertsLabel}</span>
            <input
              type="checkbox"
              checked={alertsEnabled}
              onChange={(e) => onAlertsToggle(e.target.checked)}
              className="rounded bg-slate-800 border-white/20 text-amber-500 focus:ring-amber-400"
            />
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              onClick={handleTest}
              disabled={testing}
              className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-300 hover:bg-amber-500/30 text-xs font-medium transition-all"
            >
              {testing ? t.testingMsg : t.testBtn}
            </button>
            <button
              onClick={onShowFramingGuide}
              className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/15 text-slate-300 hover:bg-white/10 text-xs font-medium transition-all"
            >
              {t.guideBtn}
            </button>
            <button
              onClick={onReportProblem}
              className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-slate-400 hover:text-slate-200 text-xs transition-all ml-auto"
            >
              {t.reportBtn}
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}

export default PhoneSettingsPanel;
