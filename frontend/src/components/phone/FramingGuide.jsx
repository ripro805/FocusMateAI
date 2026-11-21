import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * FramingGuide
 * Visual helper overlay showing recommended phone and desk area for camera framing.
 */
export function FramingGuide({ show = false, onClose = null, lang = 'bn' }) {
  if (!show) return null;

  const text = {
    bn: {
      title: 'ক্যামেরা পজিশন গাইড',
      desc: 'আপনার মুখ এবং পড়ার টেবিল যেন ক্যামেরায় স্পষ্ট দেখা যায়।',
      deskArea: 'পড়ার টেবিল / ফোন অঞ্চল',
      faceArea: 'মুখের অঞ্চল',
      dismiss: 'ঠিক আছে',
    },
    en: {
      title: 'Camera Framing Guide',
      desc: 'Position your camera so both your face and desk surface are visible.',
      deskArea: 'Desk / Phone Region',
      faceArea: 'Face Region',
      dismiss: 'Got it',
    },
  }[lang] || {};

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 z-30 pointer-events-auto bg-black/50 backdrop-blur-[2px] flex flex-col justify-between p-4"
      >
        <div className="bg-navy-900/90 border border-cyan-500/40 rounded-xl p-3 text-center shadow-lg">
          <h4 className="text-sm font-semibold text-cyan-300 font-mono">{text.title}</h4>
          <p className="text-xs text-slate-300 mt-0.5">{text.desc}</p>
        </div>

        {/* Guided Framing Boxes */}
        <div className="flex-1 flex flex-col justify-around my-2 relative pointer-events-none">
          {/* Upper face zone */}
          <div className="w-1/2 aspect-square max-h-36 mx-auto border-2 border-dashed border-cyan-400/60 rounded-full flex items-center justify-center">
            <span className="text-[10px] font-mono text-cyan-300/80 bg-navy-950/80 px-2 py-0.5 rounded">
              {text.faceArea}
            </span>
          </div>

          {/* Lower desk zone */}
          <div className="w-4/5 h-20 mx-auto border-2 border-dashed border-amber-400/60 rounded-xl flex items-center justify-center bg-amber-500/5">
            <span className="text-[10px] font-mono text-amber-300/90 bg-navy-950/80 px-2 py-0.5 rounded">
              {text.deskArea}
            </span>
          </div>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            className="w-full py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-semibold shadow-md transition-all font-mono"
          >
            {text.dismiss}
          </button>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

export default FramingGuide;
