import React, { useState } from 'react';
import { useT } from '../../i18n/I18nContext';
import { redeemVoucherCode } from '../../api/billing';

export function VoucherRedeemCard({ onRedeemed }) {
  const { t } = useT();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!code.trim()) return;

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const res = await redeemVoucherCode(code);
      setSuccess(t('billing.voucher_success') || 'Voucher redeemed successfully! Premium study tools activated.');
      setCode('');
      if (onRedeemed) onRedeemed(res);
    } catch (err) {
      const codeMsg = err.response?.data?.error?.code;
      if (codeMsg === 'VOUCHER_EXPIRED') {
        setError(t('billing.voucher_expired') || 'This voucher code has expired.');
      } else if (codeMsg === 'VOUCHER_ALREADY_REDEEMED') {
        setError(t('billing.voucher_already_used') || 'You have already redeemed this voucher.');
      } else if (codeMsg === 'VOUCHER_MAX_REDEMPTIONS_REACHED') {
        setError(t('billing.voucher_capacity_reached') || 'This voucher has reached its redemption limit.');
      } else {
        setError(t('billing.voucher_invalid') || 'Invalid voucher code. Please check and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 backdrop-blur-md">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-base">🎟️</span>
        <h4 className="text-sm font-bold text-slate-200">
          {t('billing.redeem_voucher_title') || 'Redeem Study Pass Voucher'}
        </h4>
      </div>
      <p className="text-xs text-slate-400 mb-4">
        {t('billing.redeem_voucher_desc') || 'Enter your 12-character gift code or school study pass.'}
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="e.g. 4H7K-9P2X-8M5W"
          maxLength={16}
          className="flex-1 rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2 text-xs font-mono uppercase text-slate-200 tracking-wider placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !code.trim()}
          className="rounded-xl bg-slate-800 border border-slate-700 hover:border-cyan-400 px-4 py-2 text-xs font-semibold text-slate-200 hover:text-cyan-300 disabled:opacity-50 transition"
        >
          {loading ? (t('common.loading') || 'Redeeming...') : (t('billing.redeem_btn') || 'Redeem')}
        </button>
      </form>

      {error && <p className="mt-2 text-xs text-rose-400 font-mono">{error}</p>}
      {success && <p className="mt-2 text-xs text-emerald-400 font-mono">{success}</p>}
    </div>
  );
}
