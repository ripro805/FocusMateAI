import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useT } from '../../i18n/I18nContext';
import { getPaymentStatus } from '../../api/billing';

export function PaymentStatus({ paymentId, onVerified }) {
  const { t } = useT();
  const navigate = useNavigate();
  const [payment, setPayment] = useState(null);
  const [secondsElapsed, setSecondsElapsed] = useState(0);

  useEffect(() => {
    if (!paymentId) return;

    let isMounted = true;
    const interval = setInterval(async () => {
      try {
        const data = await getPaymentStatus(paymentId);
        if (isMounted) {
          setPayment(data);
          if (data.status === 'paid') {
            clearInterval(interval);
            if (onVerified) onVerified(data);
          } else if (data.status === 'failed' || data.status === 'cancelled') {
            clearInterval(interval);
          }
        }
      } catch (e) {
        // Continue polling
      }
      setSecondsElapsed((prev) => prev + 2);
    }, 2000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [paymentId, onVerified]);

  if (!payment || payment.status === 'pending' || payment.status === 'created') {
    return (
      <div className="text-center p-8 rounded-2xl border border-slate-800 bg-slate-900/60 backdrop-blur-md">
        <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-2 border-cyan-500/20 border-t-cyan-400" />
        <h3 className="text-base font-bold text-slate-100">
          {t('billing.polling_title') || 'Verifying Payment with Gateway...'}
        </h3>
        <p className="mt-2 text-xs text-slate-400 max-w-sm mx-auto">
          {t('billing.polling_desc') || 'Mobile wallet networks (bKash/SSLCommerz) may take up to a minute to finalize transaction signals. It is safe to stay or check back later.'}
        </p>
      </div>
    );
  }

  if (payment.status === 'paid') {
    return (
      <div className="text-center p-8 rounded-2xl border border-emerald-500/30 bg-slate-900/80 backdrop-blur-md">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20 text-2xl border border-emerald-500/40">
          ✓
        </div>
        <h3 className="text-base font-bold text-emerald-300">
          {t('billing.success_title') || 'Study Pass Activated!'}
        </h3>
        <p className="mt-2 text-xs text-slate-300">
          {t('billing.success_desc') || 'Your payment has been finalized. All premium study analytics and AI features are now active.'}
        </p>
        {payment.is_gift && payment.voucher_code && (
          <div className="mt-4 p-3 rounded-xl bg-slate-950 border border-slate-700 font-mono text-xs">
            <span className="text-slate-400 block mb-1">{t('billing.gift_code_label') || 'Your Gift Pass Voucher Code'}:</span>
            <span className="text-cyan-300 font-bold text-sm tracking-wider">{payment.voucher_code}</span>
          </div>
        )}
        <div className="mt-6 flex justify-center gap-3">
          <button
            onClick={() => navigate('/app')}
            className="rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2 text-xs font-semibold text-slate-950 shadow-[0_0_15px_rgba(34,211,238,0.3)]"
          >
            {t('billing.start_studying') || 'Start Focused Session'}
          </button>
          <button
            onClick={() => navigate('/app/billing')}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white"
          >
            {t('billing.view_receipt') || 'View Billing History'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="text-center p-8 rounded-2xl border border-rose-500/30 bg-slate-900/80 backdrop-blur-md">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/20 text-xl border border-rose-500/40 text-rose-300">
        ✕
      </div>
      <h3 className="text-base font-bold text-rose-300">
        {payment.status === 'cancelled'
          ? (t('billing.cancelled_title') || 'Payment Cancelled')
          : (t('billing.failed_title') || 'Payment Incomplete')}
      </h3>
      <p className="mt-2 text-xs text-slate-400 max-w-sm mx-auto">
        {payment.status === 'cancelled'
          ? (t('billing.cancelled_desc') || 'You cancelled the payment on the gateway. No funds were charged.')
          : (t('billing.failed_desc') || 'The transaction could not be completed. Please try again or select another payment method.')}
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <button
          onClick={() => navigate('/app/upgrade')}
          className="rounded-xl bg-slate-800 border border-slate-700 hover:border-cyan-400 px-4 py-2 text-xs font-semibold text-slate-200"
        >
          {t('billing.try_again') || 'Try Again'}
        </button>
      </div>
    </div>
  );
}
