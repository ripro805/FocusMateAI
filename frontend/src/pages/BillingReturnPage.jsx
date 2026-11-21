import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { PaymentStatus } from '../components/billing/PaymentStatus';
import { useEntitlements } from '../hooks/useEntitlements';

export default function BillingReturnPage() {
  const [searchParams] = useSearchParams();
  const paymentId = searchParams.get('payment');
  const { refreshEntitlements } = useEntitlements();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {paymentId ? (
          <PaymentStatus
            paymentId={paymentId}
            onVerified={() => {
              refreshEntitlements();
            }}
          />
        ) : (
          <div className="text-center p-8 rounded-2xl border border-slate-800 bg-slate-900/60">
            <p className="text-xs text-slate-400">No payment transaction specified.</p>
          </div>
        )}
      </div>
    </div>
  );
}
