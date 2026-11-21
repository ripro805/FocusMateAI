import React, { useState } from 'react';
import { updateEnrollmentConsent } from '../../api/orgs';
import { useT } from '../../i18n/I18nContext';

export default function StudentConsentModal({ isOpen, onClose, classroomId, currentConsent, onUpdated }) {
  const { t } = useT();
  const [selected, setSelected] = useState(currentConsent || 'aggregate');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  async function handleSave() {
    setLoading(true);
    setError(null);
    try {
      const updated = await updateEnrollmentConsent(classroomId, selected);
      onUpdated?.(updated.consent_level);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to update consent settings.');
    } finally {
      setLoading(false);
    }
  }

  const tiers = [
    {
      id: 'none',
      icon: '🚫',
      title: t('consent.tierNoneTitle') || 'No Data Sharing',
      desc: t('consent.tierNoneDesc') || 'You are enrolled in the class, but zero study minutes or focus scores are shared or aggregated.',
    },
    {
      id: 'aggregate',
      icon: '👥',
      title: t('consent.tierAggregateTitle') || 'Cohort Aggregate Only (Recommended)',
      desc: t('consent.tierAggregateDesc') || 'Your study hours contribute to anonymous classroom totals (K ≥ 5). Teachers never see your personal name or individual sessions.',
    },
    {
      id: 'individual',
      icon: '👨‍🏫',
      title: t('consent.tierIndividualTitle') || 'Teacher Weekly Summary Allowed',
      desc: t('consent.tierIndividualDesc') || 'Your assigned teacher can view your weekly study hours and average focus score. Requires teacher 2-Factor Authentication and logs an audit record.',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 text-white shadow-2xl">
        <h3 className="text-xl font-bold mb-1 flex items-center gap-2">
          <span>🔒</span>
          <span>{t('consent.dialogTitle') || 'Classroom Privacy & Consent'}</span>
        </h3>
        <p className="text-xs text-slate-300 mb-4">
          {t('consent.dialogDesc') ||
            'FocusMate puts you in full control. Choose how your study telemetry is used in this classroom. You can change this at any time.'}
        </p>

        {error && (
          <div className="mb-4 p-3 bg-rose-950/50 border border-rose-500/40 rounded-xl text-xs text-rose-300">
            {error}
          </div>
        )}

        <div className="space-y-3 mb-6">
          {tiers.map((tier) => (
            <label
              key={tier.id}
              onClick={() => setSelected(tier.id)}
              className={`block p-4 rounded-xl border cursor-pointer transition ${
                selected === tier.id
                  ? 'bg-indigo-950/40 border-indigo-500 ring-1 ring-indigo-500'
                  : 'bg-slate-800/50 border-slate-700/60 hover:bg-slate-800'
              }`}
            >
              <div className="flex items-start gap-3">
                <input
                  type="radio"
                  name="consent_tier"
                  checked={selected === tier.id}
                  onChange={() => setSelected(tier.id)}
                  className="mt-1 text-indigo-500 focus:ring-0"
                />
                <div>
                  <div className="text-sm font-semibold text-white flex items-center gap-1.5">
                    <span>{tier.icon}</span>
                    <span>{tier.title}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{tier.desc}</p>
                </div>
              </div>
            </label>
          ))}
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white"
          >
            {t('common.cancel') || 'Cancel'}
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={loading}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold shadow-lg shadow-indigo-600/30 transition"
          >
            {loading ? 'Saving...' : (t('common.save') || 'Save Preferences')}
          </button>
        </div>
      </div>
    </div>
  );
}
