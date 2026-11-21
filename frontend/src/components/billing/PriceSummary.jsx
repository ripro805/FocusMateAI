import React from 'react';
import { useT } from '../../i18n/I18nContext';
import { toBengaliDigits } from '../../i18n/formatters';

export function PriceSummary({ quote }) {
  const { t, locale } = useT();
  if (!quote) return null;

  const orig = (quote.original_price_minor / 100).toFixed(2);
  const disc = (quote.discount_minor / 100).toFixed(2);
  const final = (quote.final_price_minor / 100).toFixed(2);

  const fmtOrig = locale === 'bn' ? toBengaliDigits(orig) : orig;
  const fmtDisc = locale === 'bn' ? toBengaliDigits(disc) : disc;
  const fmtFinal = locale === 'bn' ? toBengaliDigits(final) : final;

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-2.5 font-mono text-xs backdrop-blur-md">
      <div className="flex justify-between text-slate-400">
        <span>{t('billing.subtotal') || 'Subtotal'}</span>
        <span>৳ {fmtOrig}</span>
      </div>

      {quote.discount_minor > 0 && (
        <div className="flex justify-between text-emerald-400">
          <span>{t('billing.discount') || 'Coupon Discount'} ({quote.coupon_code})</span>
          <span>- ৳ {fmtDisc}</span>
        </div>
      )}

      <div className="border-t border-slate-800 pt-2.5 flex justify-between text-sm font-bold text-slate-100">
        <span>{t('billing.total') || 'Total Due'}</span>
        <span className="text-cyan-300">৳ {fmtFinal}</span>
      </div>
    </div>
  );
}
