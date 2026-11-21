import React from 'react';
import { useEntitlements } from '../../hooks/useEntitlements';
import { useT } from '../../i18n/I18nContext';

export function PremiumBadge({ className = '' }) {
  const { isPremium, inGracePeriod } = useEntitlements();
  const { t } = useT();

  if (isPremium) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-mono font-bold tracking-wider text-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.2)] ${className}`}
      >
        <span>★</span>
        <span>{t('billing.badge_premium') || 'PREMIUM'}</span>
      </span>
    );
  }

  if (inGracePeriod) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/10 px-2 py-0.5 text-[10px] font-mono font-bold text-rose-300 ${className}`}
      >
        <span>⚠</span>
        <span>{t('billing.badge_grace') || 'GRACE'}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800/60 px-2 py-0.5 text-[10px] font-mono text-slate-400 ${className}`}
    >
      <span>{t('billing.badge_free') || 'FREE'}</span>
    </span>
  );
}
