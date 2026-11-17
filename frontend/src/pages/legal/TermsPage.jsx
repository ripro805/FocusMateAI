import React from 'react';
import { Link } from 'react-router-dom';
import { LEGAL_CONFIG } from '../../content/legal/config';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#05060f] text-slate-100 flex flex-col font-sans">
      <header className="border-b border-cyan-500/10 bg-slate-950/80 backdrop-blur-md px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-cyan-400 font-bold hover:text-cyan-300">
            <span>←</span>
            <span>Back to Home</span>
          </Link>
          <span className="text-xs font-mono px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300">
            {LEGAL_CONFIG.isDraft ? 'DRAFT' : 'TERMS'}
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12 flex-1 text-sm text-slate-300 space-y-6 leading-relaxed">
        <h1 className="text-3xl font-extrabold text-white mb-2">Terms of Service</h1>
        <p className="text-xs font-mono text-slate-400 mb-8">
          Last Updated: {LEGAL_CONFIG.lastUpdated} • {LEGAL_CONFIG.companyName}
        </p>

        <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-2">1. Educational Purpose & Intended Use</h2>
        <p>
          FocusMate AI is designed exclusively as an educational study aid and focus companion for students.
          It provides real-time attention feedback and study session analytics to help students build consistent study habits.
        </p>

        <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-2">2. Prohibition of Surveillance & Remote Proctoring Abuse</h2>
        <p>
          FocusMate AI must NEVER be deployed as a coercive proctoring tool, employee monitoring surveillance software, or involuntary examination tracker.
          Users retain full unilateral control over when the camera is started and stopped.
        </p>

        <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-2">3. Age Confirmation & Parental Consent</h2>
        <p>
          Students must be at least 13 years of age, or have verified parental/guardian permission, to create a registered user account.
          Any account created in violation of this requirement will be terminated upon notification.
        </p>

        <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-2">4. Disclaimers & Limitation of Liability</h2>
        <p>
          FocusMate AI is provided "as is" without warranty of any kind. We do not guarantee academic outcomes, test results, or uninterrupted operation.
        </p>
      </main>
    </div>
  );
}
