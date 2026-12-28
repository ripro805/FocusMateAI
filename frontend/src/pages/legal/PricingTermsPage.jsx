import React from 'react';
import { useT } from '../../i18n/I18nContext';
import { LEGAL_CONFIG } from '../../content/legal/config';

export default function PricingTermsPage() {
  const { t } = useT();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8 font-sans">
        <div className="border-b border-slate-800 pb-4">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/30">
            OFFICIAL PRICING TERMS
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100 mt-3">
            {t('legal.pricing_terms_title') || 'Study Pass & Pricing Terms'}
          </h1>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Version: {LEGAL_CONFIG.version} | Last Updated: {LEGAL_CONFIG.lastUpdated}
          </p>
        </div>

        <div className="space-y-6 text-xs text-slate-300 leading-relaxed font-mono">
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-cyan-300 uppercase">1. Clear & Honest Pricing</h2>
            <p>
              All prices are stated clearly in Bangladeshi Taka (BDT) inclusive of applicable digital taxes where noted.
              FocusMate AI strictly prohibits hidden recurring auto-debits on prepaid study passes. Pass duration
              does not auto-renew unless you explicitly subscribe through an authorized recurring provider.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-cyan-300 uppercase">2. Educational Data Protection</h2>
            <p>
              Your payment status grants higher history limits and coaching quotas, but does not alter our core privacy
              guarantees: camera video, facial landmarks, and browsing URLs never leave your personal browser device.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-cyan-300 uppercase">3. Minor Purchasing</h2>
            <p>
              FocusMate AI is designed for students. Students under the legal contracting age in Bangladesh must have
              a parent or guardian authorize or complete the purchase of study passes or gift vouchers.
            </p>
          </section>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-[11px] text-slate-400">
            Entity: {LEGAL_CONFIG.companyName} • Address: {LEGAL_CONFIG.registeredAddress} • Inquiries: {LEGAL_CONFIG.contactEmail}
          </div>
        </div>
      </div>
    </div>
  );
}
