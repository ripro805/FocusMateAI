import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { apiFetch } from '../api/client.js';

export function MockGatewayPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const paymentId = searchParams.get('payment');
  const amountMinor = searchParams.get('amount') || '29900';
  const currency = searchParams.get('currency') || 'BDT';
  const ref = searchParams.get('ref') || 'MOCK_REF';

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSimulate = async (outcome) => {
    setLoading(true);
    setError('');

    try {
      if (outcome === 'success') {
        // Trigger simulated webhook notification
        await apiFetch('/api/v1/billing/webhooks/mock/', {
          method: 'POST',
          body: JSON.stringify({
            payment_id: paymentId,
            status: 'success',
            amount_minor: parseInt(amountMinor, 10),
            currency,
            provider_ref: ref,
            provider_event_id: `evt_mock_${Date.now()}`,
          }),
          skipAuth: true,
        });
        navigate(`/app/billing/return?payment=${paymentId}&provider=mock&result=success`);
      } else if (outcome === 'fail') {
        await apiFetch('/api/v1/billing/webhooks/mock/', {
          method: 'POST',
          body: JSON.stringify({
            payment_id: paymentId,
            status: 'failed',
            amount_minor: parseInt(amountMinor, 10),
            currency,
            provider_ref: ref,
            provider_event_id: `evt_mock_${Date.now()}`,
          }),
          skipAuth: true,
        });
        navigate(`/app/billing/return?payment=${paymentId}&provider=mock&result=failed`);
      } else {
        navigate(`/app/billing/return?payment=${paymentId}&provider=mock&result=cancelled`);
      }
    } catch (err) {
      setError('Simulation failed: ' + (err.message || 'Server error'));
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-3xl border border-amber-500/40 bg-slate-900/90 p-8 text-center space-y-6 backdrop-blur-md shadow-[0_0_30px_rgba(245,158,11,0.15)] font-mono">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold">
          <span>🧪</span>
          <span>DEV MOCK PAYMENT GATEWAY</span>
        </div>

        <div>
          <h2 className="text-lg font-bold text-slate-100">Simulate Hosted Checkout</h2>
          <p className="text-xs text-slate-400 mt-1">
            Testing payment: <span className="text-cyan-300">{paymentId}</span>
          </p>
          <p className="text-base font-bold text-amber-300 mt-2">
            Amount: {currency} {(parseInt(amountMinor, 10) / 100).toFixed(2)}
          </p>
        </div>

        {error && <p className="text-xs text-rose-400">{error}</p>}

        <div className="space-y-3 pt-2">
          <button
            onClick={() => handleSimulate('success')}
            disabled={loading}
            className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 text-xs transition shadow-[0_0_15px_rgba(16,185,129,0.3)]"
          >
            ✓ Simulate Successful Payment (পেমেন্ট সম্পন্ন)
          </button>
          <button
            onClick={() => handleSimulate('fail')}
            disabled={loading}
            className="w-full rounded-xl bg-rose-500/20 border border-rose-500/40 hover:bg-rose-500/30 text-rose-300 font-bold py-2.5 text-xs transition"
          >
            ✕ Simulate Payment Failure (পেমেন্ট ব্যর্থ)
          </button>
          <button
            onClick={() => handleSimulate('cancel')}
            disabled={loading}
            className="w-full rounded-xl border border-slate-700 hover:border-slate-600 text-slate-400 hover:text-slate-200 py-2 text-xs transition"
          >
            Cancel and Return (বাতিল করুন)
          </button>
        </div>
      </div>
    </div>
  );
}
