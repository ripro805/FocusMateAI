/**
 * FocusMate AI - Coach Disclaimer
 */

import React from 'react';
import { useT } from '../../i18n/I18nContext.jsx';

export default function CoachDisclaimer() {
  const t = useT();

  return (
    <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-400 flex items-start gap-2.5">
      <span className="text-cyan-400 text-sm shrink-0 mt-0.5">ℹ️</span>
      <p className="leading-relaxed">
        {t('coach.disclaimer')}
      </p>
    </div>
  );
}
