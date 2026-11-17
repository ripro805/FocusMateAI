/**
 * FocusMate AI - CoachHome Component
 * Main dashboard for the AI Study Coach featuring the Glowing Coach Orb,
 * quota chips, consent management, and responsive tabs.
 */

import React, { useState, useEffect } from 'react';
import { useCoach } from '../../hooks/useCoach.js';
import { useCoachPredictions } from '../../hooks/useCoachPredictions.js';
import CoachConsentDialog from './CoachConsentDialog.jsx';
import WeeklyPlanCard from './WeeklyPlanCard.jsx';
import FatigueInsightCard from './FatigueInsightCard.jsx';
import AskCoach from './AskCoach.jsx';
import CoachDisclaimer from './CoachDisclaimer.jsx';
import { useT, useI18n } from '../../i18n/I18nContext.jsx';

export default function CoachHome({ isAuthenticated = true, isParent = false, onApplyPomodoro }) {
  const t = useT();
  const { formatNumber } = useI18n();
  const {
    status,
    loading,
    error,
    weeklyPlan,
    reports,
    fetchStatus,
    grantConsent,
    loadWeeklyPlan,
    loadReports,
  } = useCoach();

  const { predictions } = useCoachPredictions(isAuthenticated && !isParent);

  const [activeTab, setActiveTab] = useState('weekly_plan');
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [generatingPlan, setGeneratingPlan] = useState(false);

  const isConsentGranted = status?.consent_granted || false;
  const isEnabled = status?.enabled || false;
  const quotas = status?.quotas || {};
  const isStudent = status?.role === 'student' && !isParent;

  // Initial load
  useEffect(() => {
    if (isAuthenticated && isConsentGranted && isStudent) {
      loadWeeklyPlan().catch(() => {});
      loadReports(10).catch(() => {});
    }
  }, [isAuthenticated, isConsentGranted, isStudent, loadWeeklyPlan, loadReports]);

  const handleGeneratePlan = async () => {
    setGeneratingPlan(true);
    try {
      await loadWeeklyPlan();
    } catch (err) {
      console.warn('Could not generate weekly plan:', err);
    } finally {
      setGeneratingPlan(false);
    }
  };

  // 1. Parent Mode Guard
  if (isParent || status?.role === 'parent') {
    return (
      <div className="p-8 rounded-2xl cyber-glass border border-slate-800 bg-slate-900/60 text-center max-w-lg mx-auto my-12 space-y-4">
        <div className="text-4xl">👨‍👧</div>
        <h3 className="font-heading text-lg font-bold text-white">
          {t('errors.parent_account')}
        </h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          এআই কোচ শুধুমাত্র শিক্ষার্থীদের পড়াশোনার সময় ব্যক্তিগত সহায়তার জন্য তৈরি করা হয়েছে।
        </p>
      </div>
    );
  }

  // 2. Guest / Unauthenticated Guard
  if (!isAuthenticated) {
    return (
      <div className="p-8 rounded-2xl cyber-glass border border-cyan-500/30 bg-slate-900/80 text-center max-w-lg mx-auto my-12 space-y-4">
        <div className="text-4xl">🔒</div>
        <h3 className="font-heading text-lg font-bold text-white">
          {t('errors.unauthorized')}
        </h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          আপনার পড়ার ইতিহাস বিশ্লেষণ করে ব্যক্তিগত সাপ্তাহিক রুটিন ও পরামর্শ পেতে একটি বিনামূল্যে অ্যাকাউন্টে লগইন করুন।
        </p>
        <div className="pt-2">
          <a
            href="/login"
            className="px-6 py-2.5 rounded-xl font-heading text-xs font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:brightness-110 shadow-lg shadow-cyan-500/25 inline-block"
          >
            {t('nav.login')}
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12 animate-in fade-in duration-300">
      {/* Hero Header with Glowing Coach Orb */}
      <div className="relative p-8 rounded-3xl cyber-glass border border-cyan-500/30 bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950/20 overflow-hidden shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-mono">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              FocusMate Intelligence
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-white tracking-wide">
              {t('coach.title')}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-xl">
              {t('coach.subtitle')}
            </p>
          </div>

          {/* Glowing Coach Orb */}
          <div className="relative flex flex-col items-center gap-2">
            <div className="relative w-24 h-24 flex items-center justify-center">
              {/* Outer pulsing energy halo */}
              <div
                className={`absolute inset-0 rounded-full blur-xl transition-all duration-700 ${
                  loading || generatingPlan
                    ? 'bg-violet-500/40 animate-ping'
                    : 'bg-cyan-500/30 animate-pulse-slow'
                }`}
              />
              {/* Center spherical orb */}
              <div
                className={`relative w-20 h-20 rounded-full border-2 shadow-2xl flex items-center justify-center transition-all duration-500 ${
                  loading || generatingPlan
                    ? 'bg-gradient-to-tr from-violet-600 via-purple-500 to-cyan-400 border-violet-300 shadow-[0_0_30px_rgba(139,92,246,0.6)]'
                    : 'bg-gradient-to-tr from-cyan-600 via-teal-500 to-blue-500 border-cyan-300 shadow-[0_0_30px_rgba(6,182,212,0.6)]'
                }`}
              >
                <span className="text-2xl filter drop-shadow">
                  {loading || generatingPlan ? '✨' : '🧠'}
                </span>
              </div>
            </div>
            <span className="text-[11px] font-mono font-medium text-cyan-300">
              {loading || generatingPlan
                ? t('coach.orb_status_thinking')
                : t('coach.orb_status_ready')}
            </span>
          </div>
        </div>

        {/* Quota Indicators Strip */}
        {isConsentGranted && (
          <div className="relative z-10 flex flex-wrap items-center gap-3 pt-6 mt-6 border-t border-slate-800/80">
            <div className="text-[11px] text-slate-400 font-mono">
              আজকের কোটা:
            </div>
            <span className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-slate-900/80 border border-slate-800 text-slate-300">
              সাপ্তাহিক প্ল্যান: {formatNumber(quotas.weekly_plan?.remaining ?? 2)} / {formatNumber(quotas.weekly_plan?.limit ?? 2)}
            </span>
            <span className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-slate-900/80 border border-slate-800 text-slate-300">
              সেশন মূল্যায়ন: {formatNumber(quotas.debrief?.remaining ?? 10)} / {formatNumber(quotas.debrief?.limit ?? 10)}
            </span>
            <span className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-slate-900/80 border border-slate-800 text-slate-300">
              প্রশ্নোত্তর: {formatNumber(quotas.ask?.remaining ?? 20)} / {formatNumber(quotas.ask?.limit ?? 20)}
            </span>

            <button
              onClick={() => setShowConsentModal(true)}
              className="ml-auto text-[11px] text-cyan-400 hover:text-cyan-300 underline underline-offset-4 transition-colors"
            >
              {t('coach.consent_dialog_title')}
            </button>
          </div>
        )}
      </div>

      {/* Consent Callout Banner if consent not yet granted */}
      {!isConsentGranted && (
        <div className="p-6 rounded-2xl cyber-glass border border-cyan-500/40 bg-slate-900/80 text-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="font-heading text-sm font-bold text-white flex items-center justify-center sm:justify-start gap-2">
              <span>🛡️</span> {t('coach.consent_banner_title')}
            </h3>
            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              {t('coach.consent_banner_desc')}
            </p>
          </div>
          <button
            onClick={() => setShowConsentModal(true)}
            className="px-5 py-2.5 rounded-xl font-heading text-xs font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:brightness-110 shadow-lg shadow-cyan-500/25 shrink-0 transition-all"
          >
            {t('coach.view_consent_details')}
          </button>
        </div>
      )}

      {/* Main Tabbed Area (Enabled after consent) */}
      {isConsentGranted && (
        <div className="space-y-6">
          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto">
            <button
              onClick={() => setActiveTab('weekly_plan')}
              className={`px-4 py-2 rounded-xl text-xs font-heading font-semibold transition-all ${
                activeTab === 'weekly_plan'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-md shadow-cyan-500/10'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              📅 {t('coach.tab_weekly_plan')}
            </button>
            <button
              onClick={() => setActiveTab('ask')}
              className={`px-4 py-2 rounded-xl text-xs font-heading font-semibold transition-all ${
                activeTab === 'ask'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-md shadow-cyan-500/10'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              💬 {t('coach.tab_ask')}
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-4 py-2 rounded-xl text-xs font-heading font-semibold transition-all ${
                activeTab === 'history'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-md shadow-cyan-500/10'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              📜 {t('coach.tab_history')}
            </button>
          </div>

          {/* Tab 1: Weekly Plan & Fatigue Insights */}
          {activeTab === 'weekly_plan' && (
            <div className="space-y-6">
              {/* Fatigue Predictor Card */}
              <FatigueInsightCard
                predictions={predictions}
                onApplyPomodoro={onApplyPomodoro}
              />

              {/* Weekly Plan Card */}
              {weeklyPlan ? (
                <WeeklyPlanCard
                  planReport={weeklyPlan}
                  onApplyPomodoro={onApplyPomodoro}
                />
              ) : (
                <div className="p-8 rounded-2xl cyber-glass border border-slate-800 bg-slate-900/50 text-center space-y-4">
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    {t('coach.no_weekly_plan')}
                  </p>
                  <button
                    onClick={handleGeneratePlan}
                    disabled={generatingPlan}
                    className="px-6 py-2.5 rounded-xl font-heading text-xs font-bold bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:brightness-110 shadow-lg shadow-cyan-500/25 disabled:opacity-50 transition-all"
                  >
                    {generatingPlan
                      ? t('coach.generating_plan')
                      : t('coach.generate_weekly_plan')}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Ask Coach Q&A */}
          {activeTab === 'ask' && (
            <AskCoach
              quotaRemaining={quotas.ask?.remaining ?? 20}
              quotaTotal={quotas.ask?.limit ?? 20}
              onQuestionAsked={fetchStatus}
            />
          )}

          {/* Tab 3: History */}
          {activeTab === 'history' && (
            <div className="space-y-4">
              {reports.length > 0 ? (
                reports.map((r) => (
                  <div
                    key={r.id}
                    className="p-4 rounded-xl cyber-glass border border-slate-800 bg-slate-900/60 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-white block">
                        {r.kind === 'weekly_plan' ? 'সাপ্তাহিক রুটিন' : 'সেশন মূল্যায়ন'}
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono">
                        {r.period_key || r.id.slice(0, 8)}
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                        r.source === 'fallback'
                          ? 'bg-amber-500/10 text-amber-300'
                          : 'bg-emerald-500/10 text-emerald-300'
                      }`}
                    >
                      {r.source}
                    </span>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-xs text-slate-400">
                  কোনো সংরক্ষিত রিপোর্ট পাওয়া যায়নি।
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Privacy Consent Dialog Modal */}
      <CoachConsentDialog
        isOpen={showConsentModal}
        onClose={() => setShowConsentModal(false)}
        onConsentUpdated={(granted) => {
          fetchStatus();
          if (granted) loadWeeklyPlan().catch(() => {});
        }}
        isGranted={isConsentGranted}
      />
    </div>
  );
}
