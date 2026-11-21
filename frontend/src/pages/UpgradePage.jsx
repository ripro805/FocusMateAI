import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useT } from '../i18n/I18nContext';
import { getBillingPlans, getPriceQuote, createCheckoutSession } from '../api/billing';
import { PlanCard } from '../components/billing/PlanCard';
import { PriceSummary } from '../components/billing/PriceSummary';

export default function UpgradePage() {
  const { user, isAuthenticated } = useAuth();
  const { t } = useT();
  const navigate = useNavigate();

  const [plans, setPlans] = useState([]);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [provider, setProvider] = useState('bkash');
  const [couponCode, setCouponCode] = useState('');
  const [isGift, setIsGift] = useState(false);
  const [quote, setQuote] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getBillingPlans()
      .then((data) => {
        const available = data.plans || [];
        setPlans(available);
        if (available.length > 0) {
          setSelectedPlan(available[0]);
        }
      })
      .catch(() => setError('Could not load study plans.'));
  }, []);

  // Update quote when plan or coupon changes
  useEffect(() => {
    if (!selectedPlan) return;
    getPriceQuote(selectedPlan.code, couponCode.trim())
      .then(setQuote)
      .catch((err) => {
        // If coupon invalid, fall back to base quote
        getPriceQuote(selectedPlan.code, '').then(setQuote).catch(() => {});
      });
  }, [selectedPlan, couponCode]);

  const handleCheckout = async () => {
    if (!isAuthenticated) {
      navigate('/app');
      return;
    }

    if (!user.is_email_verified) {
      setError(t('billing.verify_email_notice') || 'Please verify your email address before initiating checkout.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const idempotencyKey = `idem_${user.id}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const res = await createCheckoutSession({
        planCode: selectedPlan.code,
        provider,
        coupon: couponCode.trim(),
        isGift,
        idempotencyKey,
      });

      if (res.redirect_url) {
        window.location.href = res.redirect_url;
      }
    } catch (err) {
      const msg = err.response?.data?.error?.message || 'Could not initiate payment session.';
      setError(msg);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-10 px-4 sm:px-6 max-w-3xl mx-auto">
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">
            {t('billing.upgrade_title') || 'Select a FocusMate AI Study Pass'}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {t('billing.upgrade_desc') || 'Choose a pass duration to unlock deep analytics and coaching debriefs. No hidden subscriptions or auto-debits without explicit consent.'}
          </p>
        </div>

        {/* Plan Cards */}
        <div className="space-y-3">
          <label className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider block">
            {t('billing.choose_duration') || '1. Choose Duration / সময়সীমা নির্বাচন করুন'}
          </label>
          <div className="grid grid-cols-1 gap-3">
            {plans.map((p) => (
              <PlanCard
                key={p.code}
                plan={p}
                isSelected={selectedPlan?.code === p.code}
                onSelect={setSelectedPlan}
              />
            ))}
          </div>
        </div>

        {/* Gift Pass Toggle */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 flex items-center justify-between">
          <div>
            <h4 className="text-xs font-bold text-slate-200">
              {t('billing.gift_toggle_title') || '🎁 Buy as Gift Pass for another student?'}
            </h4>
            <p className="text-[11px] text-slate-400">
              {t('billing.gift_toggle_desc') || 'A redemption code will be generated upon payment that can be given to a child, sibling, or student.'}
            </p>
          </div>
          <input
            type="checkbox"
            checked={isGift}
            onChange={(e) => setIsGift(e.target.checked)}
            className="h-4 w-4 rounded border-slate-700 bg-slate-950 text-cyan-500 focus:ring-cyan-400"
          />
        </div>

        {/* Payment Provider Choice */}
        <div className="space-y-3">
          <label className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider block">
            {t('billing.choose_provider') || '2. Payment Method / পেমেন্ট মাধ্যম'}
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { id: 'bkash', name: 'bKash (বিকাশ)', icon: '📱' },
              { id: 'sslcommerz', name: 'Cards / MFS', icon: '💳' },
              { id: 'stripe', name: 'Stripe (Cards)', icon: '🌐' },
              { id: 'mock', name: 'Sandbox Test', icon: '🧪' },
            ].map((prov) => (
              <button
                key={prov.id}
                type="button"
                onClick={() => setProvider(prov.id)}
                className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                  provider === prov.id
                    ? 'border-cyan-400 bg-cyan-500/10 text-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.2)]'
                    : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                }`}
              >
                <span className="text-lg">{prov.icon}</span>
                <span className="text-xs font-bold font-mono mt-2">{prov.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Coupon Code Input */}
        <div className="space-y-2">
          <label className="text-xs font-mono text-slate-400 block">
            {t('billing.coupon_label') || 'Have a discount coupon? / ডিসকাউন্ট কুপন'}
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder="e.g. FOCUS20"
              className="w-48 rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-1.5 text-xs font-mono uppercase text-slate-200 tracking-wider focus:border-cyan-400 focus:outline-none"
            />
          </div>
        </div>

        {/* Price Breakdown */}
        {quote && <PriceSummary quote={quote} />}

        {/* Minor Buyer Notice */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/30 p-3 text-[11px] text-slate-400 font-mono">
          [DRAFT NOTICE: Students under legal purchasing age should have a parent or guardian authorize or complete the transaction. We do not store sensitive payment details.]
        </div>

        {error && <p className="text-xs text-rose-400 font-mono">{error}</p>}

        {/* Action Button */}
        <div>
          <button
            onClick={handleCheckout}
            disabled={loading || !selectedPlan}
            className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 py-3 text-sm font-bold text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.3)] hover:opacity-95 disabled:opacity-50 transition"
          >
            {loading
              ? (t('common.loading') || 'Redirecting to Gateway...')
              : (t('billing.continue_btn') || 'Proceed to Payment (নিরাপদ পেমেন্ট)')}
          </button>
        </div>
      </div>
    </div>
  );
}
