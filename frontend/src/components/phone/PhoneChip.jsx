import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const LABELS = {
  visible_idle: { bn: '📱 পাশে আছে', en: '📱 Idle nearby' },
  in_use:       { bn: '📱 ব্যবহার হচ্ছে', en: '📱 In use' },
};

/**
 * PhoneChip
 * HUD chip showing phone detection status. Shows in CameraHUD. Respects Privacy Mode.
 *
 * Props:
 *   state        - 'none' | 'visible_idle' | 'in_use'
 *   confidence   - 0–1
 *   isPrivacyMode - bool  (hide when true)
 *   lang         - 'bn' | 'en'
 */
export function PhoneChip({ state = 'none', confidence = 0, isPrivacyMode = false, lang = 'en' }) {
  if (state === 'none' || isPrivacyMode) return null;

  const label = LABELS[state]?.[lang] ?? LABELS[state]?.en ?? '';

  const isInUse = state === 'in_use';

  return (
    <AnimatePresence>
      <motion.div
        key={state}
        initial={{ opacity: 0, scale: 0.85, y: -4 }}
        animate={{ opacity: isInUse ? 1 : 0.65, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.85, y: -4 }}
        transition={{ duration: 0.2 }}
        className={[
          'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold select-none',
          isInUse
            ? 'bg-orange-500/90 text-white shadow-[0_0_8px_2px_rgba(249,115,22,0.5)]'
            : 'bg-amber-400/60 text-amber-900',
        ].join(' ')}
        aria-live="polite"
        aria-label={label}
      >
        {isInUse && (
          <motion.span
            className="inline-block h-2 w-2 rounded-full bg-red-300"
            animate={{ opacity: [1, 0.2, 1] }}
            transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
          />
        )}
        <span>{label}</span>
        {confidence > 0 && (
          <span className="opacity-60 text-[10px]">{Math.round(confidence * 100)}%</span>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

export default PhoneChip;
