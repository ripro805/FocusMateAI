import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const T = {
  bn: {
    title:        'ফোন ডিটেকশন চালু করবেন?',
    subtitle:     'ক্যামেরায় ফোন ব্যবহার শনাক্ত করে আপনাকে ফোকাসে রাখে।',
    whatDoes:     'কী করে:',
    doesItem1:    'ক্যামেরার দৃশ্যে ফোনের মতো বস্তু আছে কিনা দেখে।',
    doesItem2:    'সংখ্যা (confidence score) শুধু আপনার ডিভাইসেই থাকে।',
    doesNotDo:    'কী করে না:',
    noStorage:    'ভিডিও বা ছবি সংরক্ষণ করে না।',
    noUpload:     'কোনো ভিডিও বা ছবি সার্ভারে পাঠায় না।',
    noCert:       '"ফোন শনাক্ত" নয়, "ফোনের মতো দেখাচ্ছে" বলে।',
    battery:      '⚡ মাঝারি ব্যাটারি খরচ হয়।',
    local:        '🔒 মডেল সম্পূর্ণ লোকালি চলে।',
    enable:       'চালু করুন',
    skip:         'না থাক',
  },
  en: {
    title:        'Enable Phone Detection?',
    subtitle:     'Detects phone use in your camera view to help you stay focused.',
    whatDoes:     'What it does:',
    doesItem1:    'Looks for phone-like objects in the camera frame.',
    doesItem2:    'Only numbers (confidence scores) stay on your device.',
    doesNotDo:    'What it doesn\'t do:',
    noStorage:    'No video or images stored.',
    noUpload:     'No video or images sent to any server.',
    noCert:       'Says "Looks like a phone" — not "Phone detected."',
    battery:      '⚡ Moderate battery use.',
    local:        '🔒 Model runs entirely on-device.',
    enable:       'Enable',
    skip:         'Skip',
  },
};

/**
 * PhoneConsentDialog
 * First-time opt-in consent dialog shown before phone detection is enabled.
 *
 * Props:
 *   onAccept  - () => void
 *   onDecline - () => void
 *   lang      - 'bn' | 'en'
 */
export function PhoneConsentDialog({ onAccept, onDecline, lang = 'en' }) {
  const t = T[lang] ?? T.en;

  return (
    <AnimatePresence>
      {/* Backdrop */}
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onDecline}
        aria-modal="true"
        role="dialog"
        aria-labelledby="phone-consent-title"
      >
        {/* Dialog card */}
        <motion.div
          className="relative max-w-sm w-full rounded-2xl border border-white/10 bg-gray-900/80 backdrop-blur-xl shadow-2xl p-6 flex flex-col gap-4"
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Neon top accent */}
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/60 to-transparent rounded-t-2xl" />

          <div className="flex items-start gap-3">
            <span className="text-3xl" aria-hidden>📱</span>
            <div>
              <h2 id="phone-consent-title" className="text-base font-bold text-white leading-snug">
                {t.title}
              </h2>
              <p className="text-xs text-gray-300 mt-1">{t.subtitle}</p>
            </div>
          </div>

          <div className="text-xs text-gray-300 space-y-3">
            <div>
              <p className="font-semibold text-amber-300 mb-1">{t.whatDoes}</p>
              <ul className="list-disc list-inside space-y-0.5 pl-1">
                <li>{t.doesItem1}</li>
                <li>{t.doesItem2}</li>
              </ul>
            </div>
            <div>
              <p className="font-semibold text-green-300 mb-1">{t.doesNotDo}</p>
              <ul className="list-disc list-inside space-y-0.5 pl-1">
                <li>{t.noStorage}</li>
                <li>{t.noUpload}</li>
                <li>{t.noCert}</li>
              </ul>
            </div>
            <div className="flex flex-col gap-1 pt-1 border-t border-white/10">
              <span>{t.battery}</span>
              <span>{t.local}</span>
            </div>
          </div>

          <div className="flex gap-3 pt-1">
            <button
              onClick={onAccept}
              className="flex-1 rounded-xl bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-white font-semibold text-sm py-2.5 transition-colors shadow-[0_0_12px_rgba(245,158,11,0.4)]"
            >
              {t.enable}
            </button>
            <button
              onClick={onDecline}
              className="flex-1 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-gray-200 font-medium text-sm py-2.5 transition-colors"
            >
              {t.skip}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default PhoneConsentDialog;
