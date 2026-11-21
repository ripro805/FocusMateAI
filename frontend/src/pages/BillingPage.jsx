import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useT } from '../i18n/I18nContext';
import { useEntitlements } from '../hooks/useEntitlements';
import { getPaymentHistory, startFreeTrial, cancelAutoRenewSubscription } from '../api/billing';
import { PremiumBadge } from '../components/billing/PremiumBadge';
import { VoucherRedeemCard } from '../components/billing/VoucherRedeemCard';
import { ReferralCard } from '../components/billing/ReferralCard';
import { toBengaliDigits } from '../i18n/formatters';

export default function BillingPage() {
  const { user } = useAuth();
  const { t, locale } = useT();
  const navigate = useNavigate();
  const { isPremium, premiumUntil, sources, inGracePeriod, refreshEntitlements } = useEntitlements();

  const [history, setHistory] = useState([]);
  const [trialLoading, setTrialLoading] = useState(false);
  const [trialMsg, setTrialMsg] = useState('');
  const [trialErr, setTrialErr] = useState('');

  const loadHistory = () => {
    getPaymentHistory()
      .then((data) => setHistory(data.results || data || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleStartTrial = async () => {
    setTrialLoading(true);
    setTrialMsg('');
    setTrialErr('');
    try {
      await startFreeTrial();
      setTrialMsg(t('billing.trial_success') || 'Complimentary trial pass activated! Enjoy 14 days of full access.');
      refreshEntitlements();
    } catch (err) {
      const code = err.response?.data?.error?.code;
      if (code === 'EMAIL_VERIFICATION_REQUIRED') {
        setTrialErr(t('billing.verify_email_notice') || 'Please verify your email address first.');
      } else {
        setTrialErr(t('billing.trial_used') || 'Free trial has already been used on this account.');
      }
    } finally {
      setTrialLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-10 px-4 sm:px-6 max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">
            {t('billing.hub_title') || 'Billing & Passes'}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {t('billing.hub_desc') || 'Manage your active study passes, redemption codes, receipts, and invite rewards.'}
          </p>
        </div>

        <button
          onClick={() => navigate('/app/upgrade')}
          className="rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2 text-xs font-bold text-slate-950 shadow-[0_0_15px_rgba(34,211,238,0.25)] hover:opacity-95 transition"
        >
          {t('billing.get_study_pass') || '+ Get Study Pass'}
        </button>
      </div>

      {/* Active Pass Status Card */}
      <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6 backdrop-blur-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-200">
                {t('billing.current_tier_label') || 'Current Pass Tier'}:
              </span>
              <PremiumBadge />
            </div>

            {isPremium && premiumUntil && (
              <p className="text-xs text-slate-400 font-mono">
                {t('billing.valid_until') || 'Active until'}:{' '}
                <span className="text-cyan-300 font-bold">
                  {new Date(premiumUntil).toLocaleDateString(locale === 'bn' ? 'bn-BD' : 'en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </span>
              </p>
            )}

            {!isPremium && !inGracePeriod && (
              <p className="text-xs text-slate-400">
                {t('billing.free_desc') || 'You are on the Free Study Pass. Core focus detection and 90-day analytics are active.'}
              </p>
            )}
          </div>

          {!isPremium && (
            <div className="space-y-1">
              <button
                onClick={handleStartTrial}
                disabled={trialLoading}
                className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 px-3.5 py-1.5 text-xs font-semibold text-cyan-300 transition"
              >
                {trialLoading ? (t('common.loading') || 'Activating...') : (t('billing.start_trial_btn') || 'Activate 14-Day Free Trial')}
              </button>
              {trialMsg && <p className="text-[11px] text-emerald-400 font-mono">{trialMsg}</p>}
              {trialErr && <p className="text-[11px] text-rose-400 font-mono">{trialErr}</p>}
            </div>
          )}
        </div>
      </div>

      {/* Cards Grid: Voucher & Referral */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <VoucherRedeemCard
          onRedeemed={() => {
            refreshEntitlements();
            loadHistory();
          }}
        />
        <ReferralCard />
      </div>

      {/* Payment & Receipt History */}
      <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6 backdrop-blur-md">
        <h3 className="text-sm font-bold text-slate-200 mb-4">
          {t('billing.history_title') || 'Payment & Receipt History'}
        </h3>

        {history.length === 0 ? (
          <p className="text-xs text-slate-500 font-mono py-4 text-center">
            {t('billing.no_history') || 'No payment records found on this account.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-800 text-slate-500 uppercase tracking-wider">
                  <th className="pb-3">{t('billing.col_date') || 'Date'}</th>
                  <th className="pb-3">{t('billing.col_plan') || 'Plan'}</th>
                  <th className="pb-3">{t('billing.col_amount') || 'Amount'}</th>
                  <th className="pb-3">{t('billing.col_status') || 'Status'}</th>
                  <th className="pb-3 text-right">{t('billing.col_receipt') || 'Receipt'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {history.map((item) => {
                  const amount = (item.amount_minor / 100).toFixed(2);
                  const fmtAmount = locale === 'bn' ? toBengaliDigits(amount) : amount;
                  return (
                    <tr key={item.id} className="hover:bg-slate-800/30">
                      <td className="py-3 text-slate-400">
                        {new Date(item.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 font-bold text-slate-200">
                        {locale === 'bn' ? item.plan_name_bn || item.plan_name_en : item.plan_name_en}
                        {item.is_gift && <span className="ml-1.5 text-[10px] text-amber-400">[Gift]</span>}
                      </td>
                      <td className="py-3 text-cyan-300">
                        {item.currency} {fmtAmount}
                      </td>
                      <td className="py-3">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                            item.status === 'paid'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        {item.status === 'paid' && (
                          <button
                            onClick={() => navigate(`/app/billing/receipts/${item.id}`)}
                            className="text-cyan-400 hover:text-cyan-300 hover:underline"
                          >
                            {t('billing.print_receipt') || 'View Receipt'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
