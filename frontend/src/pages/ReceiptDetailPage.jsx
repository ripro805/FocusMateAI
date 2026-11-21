import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useT } from '../i18n/I18nContext';
import { getReceipt } from '../api/billing';
import { toBengaliDigits } from '../i18n/formatters';

export default function ReceiptDetailPage() {
  const { id } = useParams();
  const { t, locale } = useT();
  const navigate = useNavigate();
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    getReceipt(id)
      .then(setReceipt)
      .catch(() => setError('Could not load official receipt.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-cyan-500/20 border-t-cyan-400" />
      </div>
    );
  }

  if (error || !receipt) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <p className="text-sm text-rose-400 font-mono">{error || 'Receipt not found.'}</p>
          <button
            onClick={() => navigate('/app/billing')}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold"
          >
            Back to Billing
          </button>
        </div>
      </div>
    );
  }

  const seller = receipt.seller_snapshot || {};
  const amount = (receipt.amount_minor / 100).toFixed(2);
  const fmtAmount = locale === 'bn' ? toBengaliDigits(amount) : amount;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-10 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Navigation & Print Action Bar (Hidden on print) */}
        <div className="flex items-center justify-between print:hidden">
          <button
            onClick={() => navigate('/app/billing')}
            className="text-xs text-slate-400 hover:text-cyan-300 font-mono"
          >
            ← {t('billing.back_to_billing') || 'Back to Billing History'}
          </button>

          <button
            onClick={() => window.print()}
            className="rounded-xl bg-cyan-500/10 border border-cyan-500/30 px-3.5 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 transition flex items-center gap-1.5"
          >
            <span>🖨️</span>
            <span>{t('billing.print_receipt_btn') || 'Print / Save as PDF'}</span>
          </button>
        </div>

        {/* Printable Official Receipt Sheet */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-8 space-y-8 font-mono backdrop-blur-md print:border-none print:bg-white print:text-black print:p-0">
          {/* Header */}
          <div className="flex justify-between items-start border-b border-slate-800 print:border-gray-300 pb-6">
            <div>
              <h1 className="text-xl font-bold tracking-wider text-cyan-300 print:text-black">
                FOCUSMATE AI
              </h1>
              <p className="text-xs text-slate-400 print:text-gray-600 mt-1">
                {seller.company_name || 'FocusMate Technologies Ltd.'}
              </p>
              <p className="text-[11px] text-slate-500 print:text-gray-500">
                {seller.address || 'Dhaka, Bangladesh'}
              </p>
              <p className="text-[11px] text-slate-500 print:text-gray-500">
                BIN/VAT: {seller.bin_vat_number || 'N/A'}
              </p>
            </div>

            <div className="text-right">
              <span className="text-xs text-slate-500 print:text-gray-500 block uppercase">
                Official Receipt / রসিদ
              </span>
              <span className="text-sm font-bold text-slate-100 print:text-black">
                {receipt.number}
              </span>
              <span className="text-xs text-slate-400 print:text-gray-600 block mt-1">
                {new Date(receipt.issued_at).toLocaleDateString()}
              </span>
            </div>
          </div>

          {/* Billed To */}
          <div>
            <span className="text-xs text-slate-500 print:text-gray-500 uppercase block">
              Billed To / গ্রাহকের বিবরণ:
            </span>
            <span className="text-sm font-bold text-slate-200 print:text-black">
              {receipt.buyer_display_name}
            </span>
          </div>

          {/* Line Items Table */}
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 print:border-gray-300 text-slate-500 print:text-gray-600 uppercase">
                <th className="pb-2">Item Description</th>
                <th className="pb-2 text-right">Qty</th>
                <th className="pb-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40 print:divide-gray-200">
              {(receipt.line_items || []).map((item, idx) => {
                const itemTotal = (item.total_minor / 100).toFixed(2);
                return (
                  <tr key={idx}>
                    <td className="py-3 text-slate-200 print:text-black">
                      {locale === 'bn' ? item.description_bn || item.description : item.description}
                    </td>
                    <td className="py-3 text-right text-slate-400 print:text-gray-600">{item.quantity}</td>
                    <td className="py-3 text-right font-bold text-slate-200 print:text-black">
                      ৳ {locale === 'bn' ? toBengaliDigits(itemTotal) : itemTotal}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Total & Tax Disclaimers */}
          <div className="border-t border-slate-800 print:border-gray-300 pt-4 flex flex-col items-end space-y-1">
            <div className="flex justify-between w-48 text-sm font-bold text-cyan-300 print:text-black">
              <span>Total Paid:</span>
              <span>{receipt.currency} {fmtAmount}</span>
            </div>
            <p className="text-[10px] text-slate-500 print:text-gray-500 text-right mt-2 max-w-sm">
              {receipt.tax_fields?.note || '[PLACEHOLDER: VAT exemption under Bangladesh Digital Education Services Clause]'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
