import React, { useState, useEffect } from 'react';
import { useT } from '../../i18n/I18nContext';
import { getReferralStats } from '../../api/billing';
import { toBengaliDigits } from '../../i18n/formatters';

export function ReferralCard() {
  const { t, locale } = useT();
  const [stats, setStats] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    getReferralStats()
      .then(setStats)
      .catch(() => {});
  }, []);

  if (!stats) return null;

  const rewarded = locale === 'bn' ? toBengaliDigits(stats.rewarded_count) : stats.rewarded_count;
  const pending = locale === 'bn' ? toBengaliDigits(stats.pending_count) : stats.pending_count;

  const handleCopy = () => {
    navigator.clipboard?.writeText(stats.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-md">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-base">🤝</span>
        <h4 className="text-sm font-bold text-slate-200">
          {t('billing.referral_title') || 'Invite Friends & Earn Study Passes'}
        </h4>
      </div>
      <p className="text-xs text-slate-400 mb-4">
        {t('billing.referral_desc') || 'Share your referral code with study partners. When they complete a 15-minute focused session, both of you earn 7 days of free premium tools.'}
      </p>

      <div className="flex items-center gap-2 mb-3">
        <div className="flex-1 rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-xs font-mono font-bold text-cyan-300 tracking-wider">
          {stats.code}
        </div>
        <button
          onClick={handleCopy}
          className="rounded-xl bg-cyan-500/10 border border-cyan-500/30 px-3 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 transition"
        >
          {copied ? (t('common.copied') || 'Copied!') : (t('common.copy') || 'Copy')}
        </button>
      </div>

      <div className="flex gap-4 text-xs font-mono text-slate-400">
        <div>
          <span className="text-slate-500">{t('billing.rewarded_referrals') || 'Rewarded'}: </span>
          <span className="text-emerald-400 font-bold">{rewarded}</span>
        </div>
        <div>
          <span className="text-slate-500">{t('billing.pending_referrals') || 'Pending'}: </span>
          <span className="text-amber-400 font-bold">{pending}</span>
        </div>
      </div>
    </div>
  );
}
