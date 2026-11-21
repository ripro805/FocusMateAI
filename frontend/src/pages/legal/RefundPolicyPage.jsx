import React from 'react';
import { useT } from '../../i18n/I18nContext';
import { LEGAL_CONFIG } from '../../content/legal/config';

export default function RefundPolicyPage() {
  const { t } = useT();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8 font-sans">
        <div className="border-b border-slate-800 pb-4">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
            DRAFT FOR LEGAL COUNSEL REVIEW
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100 mt-3">
            {t('legal.refund_title') || 'Study Pass Refund & Cancellation Policy'}
          </h1>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Version: {LEGAL_CONFIG.version} | Last Updated: {LEGAL_CONFIG.lastUpdated}
          </p>
        </div>

        <div className="space-y-6 text-xs text-slate-300 leading-relaxed font-mono">
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-cyan-300 uppercase">1. Prepaid Study Passes</h2>
            <p>
              FocusMate AI study passes are prepaid digital services granting instant access to computing resources,
              on-device model synchronization, and private AI study debriefs. Because access is granted immediately
              upon payment finalization, passes are generally non-refundable once activated.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-cyan-300 uppercase">2. 7-Day Student Protection Guarantee</h2>
            <p>
              If you experience technical defects preventing the use of FocusMate AI on your device (e.g. unsupported
              WebAssembly hardware acceleration) and our support team cannot resolve it within 7 calendar days of purchase,
              you may request a full refund by contacting <span className="text-cyan-300">{LEGAL_CONFIG.supportEmail}</span>.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-cyan-300 uppercase">3. Duplicate Charges</h2>
            <p>
              In the rare event of network duplicate deductions by local mobile financial services (bKash/Nagad),
              our automated reconciliation engine or manual staff audit will promptly refund duplicate amounts to
              the original payment instrument within 5 to 7 business days.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-cyan-300 uppercase">4. Gift Vouchers</h2>
            <p>
              Gift pass voucher codes that remain unredeemed may be cancelled by the purchaser for a full refund within
              14 days of purchase. Once a voucher code has been redeemed by any student account, it is non-refundable.
            </p>
          </section>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-[11px] text-slate-400">
            [PLACEHOLDER: Legal jurisdiction is governed under {LEGAL_CONFIG.jurisdiction}. Entity: {LEGAL_CONFIG.companyName}, Registered Address: {LEGAL_CONFIG.registeredAddress}]
          </div>
        </div>
      </div>
    </div>
  );
}
