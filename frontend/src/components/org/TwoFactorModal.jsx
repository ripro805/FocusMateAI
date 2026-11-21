import React, { useState } from 'react';
import { setupOrg2FA, verifyOrg2FA } from '../../api/orgs';
import { useT } from '../../i18n/I18nContext';

export default function TwoFactorModal({ isOpen, onClose, onSuccess }) {
  const { t } = useT();
  const [step, setStep] = useState('prompt'); // 'prompt' | 'setup'
  const [secretData, setSecretData] = useState(null);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  async function handleStartSetup() {
    setLoading(true);
    setError(null);
    try {
      const res = await setupOrg2FA();
      setSecretData(res);
      setStep('setup');
    } catch (err) {
      setError(err.message || 'Failed to initialize 2FA');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await verifyOrg2FA(code);
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Invalid 2FA code. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 text-white shadow-2xl">
        <h3 className="text-xl font-bold mb-2 flex items-center gap-2">
          <span>🛡️</span>
          <span>{t('org.twoFactorTitle') || 'Staff 2-Factor Authentication'}</span>
        </h3>
        <p className="text-sm text-slate-300 mb-4">
          {t('org.twoFactorDesc') ||
            'To protect student privacy, viewing individual study summaries requires active 2-Factor Authentication (valid for 4 hours).'}
        </p>

        {error && (
          <div className="mb-4 p-3 bg-rose-950/50 border border-rose-500/40 rounded-xl text-xs text-rose-300">
            {error}
          </div>
        )}

        {step === 'prompt' ? (
          <div>
            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                {t('org.enter6DigitCode') || 'Enter 6-Digit Authenticator Code'}
              </label>
              <input
                type="text"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-center text-2xl tracking-widest font-mono text-emerald-400 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div className="flex gap-2 mb-4">
              <button
                type="button"
                onClick={handleVerify}
                disabled={loading || code.length !== 6}
                className="flex-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-medium py-2.5 rounded-xl transition"
              >
                {loading ? 'Verifying...' : (t('org.verify') || 'Verify & Continue')}
              </button>
            </div>
            <div className="text-center">
              <button
                type="button"
                onClick={handleStartSetup}
                className="text-xs text-indigo-400 hover:text-indigo-300 underline"
              >
                {t('org.needSetup2FA') || 'Need to set up authenticator app?'}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="p-4 bg-slate-800/80 rounded-xl border border-slate-700 mb-4 text-center">
              <p className="text-xs text-slate-400 mb-2">
                {t('org.scanInApp') || 'Enter this secret key in Google Authenticator or 1Password:'}
              </p>
              <code className="text-sm font-mono text-amber-300 break-all bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-700 select-all block">
                {secretData?.secret}
              </code>
            </div>

            <div className="mb-4">
              <input
                type="text"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit code"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-center text-xl font-mono text-emerald-400"
              />
            </div>

            <button
              type="button"
              onClick={handleVerify}
              disabled={loading || code.length !== 6}
              className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-medium py-2.5 rounded-xl transition"
            >
              {loading ? 'Confirming...' : 'Confirm Setup'}
            </button>
          </div>
        )}

        <div className="mt-4 pt-3 border-t border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-slate-400 hover:text-white px-3 py-1.5 rounded-lg"
          >
            {t('common.cancel') || 'Cancel'}
          </button>
        </div>
      </div>
    </div>
  );
}
