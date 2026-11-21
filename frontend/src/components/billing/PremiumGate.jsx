import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useEntitlements } from '../../hooks/useEntitlements';
import { useT } from '../../i18n/I18nContext';

export function PremiumGate({
  featureKey,
  children,
  fallback,
  benefitText,
  isLiveSession = false,
}) {
  const { hasFeature, isPremium, upsellAllowed } = useEntitlements();
  const { t } = useT();
  const navigate = useNavigate();

  // If user has feature or is premium, render children
  if (isPremium || hasFeature(featureKey)) {
    return <>{children}</>;
  }

  // Live session non-negotiable rule: never show upsell during active study or on live cockpit
  if (isLiveSession) {
    return fallback ? <>{fallback}</> : null;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  return (
    <div className="relative rounded-2xl border border-cyan-500/20 bg-slate-900/60 p-6 text-center backdrop-blur-md">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-cyan-500/10 text-xl border border-cyan-500/30">
        ✨
      </div>
      <h3 className="text-base font-bold text-slate-100">
        {t('billing.gate_title') || 'Premium Study Tool'}
      </h3>
      <p className="mx-auto mt-2 max-w-md text-xs text-slate-400">
        {benefitText || t('billing.gate_benefit_default') || 'Unlock deep 365-day study history, extended AI study debriefs, and cosmetic themes.'}
      </p>

      {upsellAllowed && (
        <div className="mt-4">
          <button
            onClick={() => navigate('/app/upgrade')}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2 text-xs font-semibold text-slate-950 shadow-[0_0_15px_rgba(34,211,238,0.3)] transition hover:opacity-90"
          >
            <span>{t('billing.unlock_btn') || 'Upgrade to Premium'}</span>
            <span>→</span>
          </button>
        </div>
      )}
    </div>
  );
}
