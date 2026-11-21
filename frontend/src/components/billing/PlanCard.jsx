import React from 'react';
import { useT } from '../../i18n/I18nContext';
import { toBengaliDigits } from '../../i18n/formatters';

export function PlanCard({ plan, isSelected, onSelect }) {
  const { t, locale } = useT();
  const price = (plan.price_minor / 100).toFixed(0);
  const formattedPrice = locale === 'bn' ? toBengaliDigits(price) : price;
  const days = locale === 'bn' ? toBengaliDigits(plan.period_days) : plan.period_days;

  return (
    <div
      onClick={() => onSelect(plan)}
      className={`relative cursor-pointer rounded-2xl border p-5 transition-all ${
        isSelected
          ? 'border-cyan-400 bg-slate-900/90 shadow-[0_0_20px_rgba(34,211,238,0.25)] ring-1 ring-cyan-400'
          : 'border-slate-800 bg-slate-900/40 hover:border-slate-700 hover:bg-slate-900/60'
      }`}
    >
      {isSelected && (
        <div className="absolute -top-3 right-4 rounded-full bg-cyan-500 px-2.5 py-0.5 text-[10px] font-mono font-bold text-slate-950 uppercase tracking-wider">
          {t('billing.selected') || 'Selected'}
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-bold text-slate-100">
            {locale === 'bn' ? plan.name_bn || plan.name_en : plan.name_en}
          </h4>
          <p className="mt-1 text-xs text-slate-400">
            {locale === 'bn' ? plan.description_bn || plan.description_en : plan.description_en}
          </p>
        </div>
        <div className="text-right">
          <div className="flex items-baseline gap-1">
            <span className="text-xs font-mono text-slate-400">৳</span>
            <span className="text-xl font-bold font-mono text-cyan-300">{formattedPrice}</span>
          </div>
          <span className="text-[11px] font-mono text-slate-500">
            /{days} {t('billing.days') || 'days'}
          </span>
        </div>
      </div>
    </div>
  );
}
