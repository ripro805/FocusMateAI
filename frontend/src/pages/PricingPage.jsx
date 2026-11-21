import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useT } from '../i18n/I18nContext';
import { getBillingPlans } from '../api/billing';
import { toBengaliDigits } from '../i18n/formatters';

export default function PricingPage() {
  const { t, locale } = useT();
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);

  useEffect(() => {
    getBillingPlans()
      .then((data) => setPlans(data.plans || []))
      .catch(() => {});
  }, []);

  const neverPaywalled = [
    { key: 'live_detection', title: 'Live Vision Detection & Calibration', bn: 'অন-ডিভাইস ভিশন ও পার্সোনাল ক্যালিব্রেশন' },
    { key: 'smart_alerts', title: 'Smart Cognitive Alerts & Gentle Audio', bn: 'স্মার্ট নোটিফিকেশন ও শান্ত জেন্টল অডিও' },
    { key: 'guest_mode', title: 'Guest Mode & Offline Sync Queue', bn: 'গেস্ট মোড ও অফলাইন স্বয়ংক্রিয় সিঙ্ক' },
    { key: 'pomodoro', title: 'Smart Pomodoro Timer', bn: 'স্মার্ট পোমোডোরো স্টাডি টাইমার' },
    { key: 'gamification', title: 'Core Gamification (XP, Levels, Streaks, Badges)', bn: 'গ্যামিফিকেশন (এক্সপি, লেভেল, স্ট্রিক ও ব্যাজ)' },
    { key: 'dashboard_basic', title: '90-Day Visual Analytics History', bn: '৯০ দিনের পরিপূর্ণ হিস্ট্রি ও চার্ট' },
    { key: 'privacy_controls', title: 'Data Export, Privacy Controls & Account Deletion', bn: 'ডাটা এক্সপোর্ট ও তাৎক্ষণিক অ্যাকাউন্ট ডিলিট' },
    { key: 'coach_crisis', title: 'AI Coach Crisis Helpline Pre-Filter', bn: 'মানসিক স্বাস্থ্য হেল্পলাইন ও সেফটি ফিল্টার' },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-12">
        {/* Header */}
        <div className="text-center space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
            {t('pricing.badge') || 'Honest & Student-Friendly Pricing'}
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-400">
            {t('pricing.title') || 'Study Passes for Focused Minds'}
          </h1>
          <p className="text-sm text-slate-400 max-w-xl mx-auto">
            {t('pricing.subtitle') || 'Core study tools are forever free and private. Upgrade when you need extended history and deeper AI coaching debriefs.'}
          </p>
        </div>

        {/* Plans Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((p) => {
            const price = (p.price_minor / 100).toFixed(0);
            const fmtPrice = locale === 'bn' ? toBengaliDigits(price) : price;
            const days = locale === 'bn' ? toBengaliDigits(p.period_days) : p.period_days;

            return (
              <div
                key={p.code}
                className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6 flex flex-col justify-between backdrop-blur-md hover:border-cyan-500/40 transition"
              >
                <div>
                  <h3 className="text-lg font-bold text-slate-100">
                    {locale === 'bn' ? p.name_bn : p.name_en}
                  </h3>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-sm font-mono text-slate-400">৳</span>
                    <span className="text-3xl font-extrabold font-mono text-cyan-300">{fmtPrice}</span>
                    <span className="text-xs font-mono text-slate-500">/{days} {locale === 'bn' ? 'দিন' : 'days'}</span>
                  </div>
                  <p className="mt-3 text-xs text-slate-400">
                    {locale === 'bn' ? p.description_bn : p.description_en}
                  </p>
                </div>

                <div className="mt-8">
                  <button
                    onClick={() => navigate('/app/upgrade')}
                    className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 py-2.5 text-xs font-bold text-slate-950 shadow-[0_0_15px_rgba(34,211,238,0.25)] hover:opacity-95 transition"
                  >
                    {t('pricing.choose_pass') || 'Select Pass'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Non-Negotiable Protected Features Card */}
        <div className="rounded-3xl border border-emerald-500/30 bg-emerald-950/10 p-6 sm:p-8 backdrop-blur-md">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-2xl">🛡️</span>
            <div>
              <h2 className="text-lg font-bold text-emerald-300">
                {t('pricing.never_paywalled_title') || 'Our Non-Negotiable Free Invariants'}
              </h2>
              <p className="text-xs text-slate-400">
                {t('pricing.never_paywalled_desc') || 'We will never paywall essential study focus, personal privacy, or student safety.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 text-xs font-mono">
            {neverPaywalled.map((item) => (
              <div key={item.key} className="flex items-start gap-2 text-slate-300">
                <span className="text-emerald-400 font-bold">✓</span>
                <span>{locale === 'bn' ? item.bn : item.title}</span>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ Section */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900/40 p-6 sm:p-8 backdrop-blur-md space-y-6">
          <h2 className="text-lg font-bold text-slate-100">
            {t('pricing.faq_title') || 'Frequently Asked Questions'}
          </h2>

          <div className="space-y-4 text-xs text-slate-300">
            <div>
              <h3 className="font-bold text-slate-200 mb-1">
                {t('pricing.faq_q1') || 'What payment methods are supported in Bangladesh?'}
              </h3>
              <p className="text-slate-400">
                {t('pricing.faq_a1') || 'We support bKash, Nagad, Rocket, local Visa/Mastercard debit cards via SSLCommerz, and international cards via Stripe.'}
              </p>
            </div>
            <div>
              <h3 className="font-bold text-slate-200 mb-1">
                {t('pricing.faq_q2') || 'Can parents purchase passes for students?'}
              </h3>
              <p className="text-slate-400">
                {t('pricing.faq_a2') || 'Yes! Parent accounts can purchase gift passes. A 12-character gift voucher code is generated which students can redeem on their account.'}
              </p>
            </div>
            <div>
              <h3 className="font-bold text-slate-200 mb-1">
                {t('pricing.faq_q3') || 'What happens when my study pass expires?'}
              </h3>
              <p className="text-slate-400">
                {t('pricing.faq_a3') || 'Your account transitions smoothly to the free tier. Your study history and streaks remain completely intact.'}
              </p>
            </div>
          </div>
        </div>

        {/* DRAFT Notice */}
        <div className="text-center text-[11px] font-mono text-slate-500">
          [DRAFT NOTICE: Prices shown are test environment illustrations. VAT & terms subject to final legal review.]
        </div>
      </div>
    </div>
  );
}
