/**
 * FocusMate AI - Coach Consent Dialog
 * Explicit, transparent privacy policy and allow-list disclosure.
 */

import React, { useState, useEffect } from 'react';
import { coachApi } from '../../api/coach.js';
import { useT, useI18n } from '../../i18n/I18nContext.jsx';

export default function CoachConsentDialog({ isOpen, onClose, onConsentUpdated, isGranted = false }) {
  const t = useT();
  const { locale } = useI18n();
  const [consentInfo, setConsentInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      coachApi.getConsentInfo()
        .then((data) => setConsentInfo(data))
        .catch((err) => console.warn('Could not load consent info:', err))
        .finally(() => setLoading(false));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleGrant = async () => {
    setActionLoading(true);
    try {
      await coachApi.updateConsent(true, consentInfo?.current_version || 1);
      if (onConsentUpdated) onConsentUpdated(true);
      onClose();
    } catch (err) {
      alert(err.message || 'Error granting consent');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRevoke = async () => {
    setActionLoading(true);
    try {
      await coachApi.updateConsent(false);
      if (onConsentUpdated) onConsentUpdated(false);
      onClose();
    } catch (err) {
      alert(err.message || 'Error revoking consent');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteData = async () => {
    if (!window.confirm(t('coach.delete_confirm'))) return;
    setActionLoading(true);
    try {
      await coachApi.deleteCoachData();
      if (onConsentUpdated) onConsentUpdated(false);
      onClose();
    } catch (err) {
      alert(err.message || 'Error deleting data');
    } finally {
      setActionLoading(false);
    }
  };

  const allowList = consentInfo?.allowlist_fields?.[locale] || [
    'মোট পড়ার ও ফোকাস মিনিট (পূর্ণসংখ্যায় রাউন্ডেড)',
    'ওয়েটেড ফোকাস স্কোর এবং ডেল্টা পরিবর্তন',
    'বিষয়সমূহের কোডনাম (S1, S2...) এবং পড়ার সময়',
    'সর্বোচ্চ মনোযোগের ২ ঘণ্টার সময়কাল (যেমন: 09-11)',
    'দৈনিক পড়ার লক্ষ্য ও স্ট্রিক স্তর',
  ];

  const neverSentList = consentInfo?.never_sent_fields?.[locale] || [
    'ওয়েবক্যাম ভিডিও, ছবি বা স্ক্রিনশট',
    'ফেস ল্যান্ডমার্ক বা আইরিশ কোঅর্ডিনেট',
    'আসল নাম, ডাকনাম, ইমেইল বা আইডি',
    'সার্কেল, লিডারবোর্ড বা পরিবারের তথ্য',
    'কাঁচা সেকেন্ড-বাই-সেকেন্ড সেশন টাইমলাইন',
    'আইপি অ্যাড্রেস বা ডিভাইস সম্পর্কিত ডেটা',
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-xl p-6 rounded-2xl cyber-glass border border-cyan-500/40 bg-slate-900/95 text-slate-100 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
          aria-label={t('common.close')}
        >
          ✕
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-2xl">
            🛡️
          </div>
          <div>
            <h3 className="font-heading text-lg font-bold text-white tracking-wide">
              {t('coach.consent_dialog_title')}
            </h3>
            <p className="text-xs text-slate-400">
              {t('coach.subtitle')}
            </p>
          </div>
        </div>

        {/* Core Privacy Promise */}
        <div className="p-3.5 rounded-xl bg-cyan-950/40 border border-cyan-500/30 text-xs text-cyan-200 mb-5 leading-relaxed">
          {t('coach.consent_banner_desc')}
        </div>

        {/* Allow-list */}
        <div className="mb-5">
          <h4 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
            <span>✓</span> {t('coach.allowlist_title')}
          </h4>
          <ul className="space-y-1.5 text-xs text-slate-300">
            {allowList.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-emerald-400 mt-0.5">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Never Sent List */}
        <div className="mb-6">
          <h4 className="text-xs font-semibold text-rose-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
            <span>✕</span> {t('coach.never_sent_title')}
          </h4>
          <ul className="space-y-1.5 text-xs text-slate-300">
            {neverSentList.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-rose-400 mt-0.5">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-800">
          {isGranted ? (
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                onClick={handleRevoke}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/30 transition-colors"
              >
                {t('coach.consent_button_revoke')}
              </button>
              <button
                onClick={handleDeleteData}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-rose-300 hover:bg-slate-800 transition-colors"
              >
                {t('coach.delete_coach_data')}
              </button>
            </div>
          ) : (
            <button
              onClick={handleGrant}
              disabled={actionLoading}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl font-heading text-xs font-bold bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:brightness-110 shadow-lg shadow-cyan-500/25 transition-all"
            >
              {t('coach.consent_button_enable')}
            </button>
          )}

          <button
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white"
          >
            {t('common.cancel')}
          </button>
        </div>
      </div>
    </div>
  );
}
