import React from 'react';
import { Link } from 'react-router-dom';
import { LEGAL_CONFIG } from '../../content/legal/config';

export default function DpaPage() {
  return (
    <div className="min-h-screen bg-[#05060f] text-slate-100 flex flex-col font-sans">
      <header className="border-b border-cyan-500/10 bg-slate-950/80 backdrop-blur-md px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link to="/privacy" className="flex items-center gap-2 text-cyan-400 font-bold hover:text-cyan-300">
            <span>←</span>
            <span>Back to Privacy Policy</span>
          </Link>
          <span className="text-xs font-mono px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300">
            B2B DATA PROCESSING AGREEMENT
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12 flex-1 text-sm text-slate-300 space-y-6 leading-relaxed">
        <div>
          <h1 className="text-3xl font-extrabold text-white mb-2">Data Processing Agreement (DPA)</h1>
          <p className="text-xs font-mono text-slate-400">
            Version {LEGAL_CONFIG.version} • Effective {LEGAL_CONFIG.lastUpdated} • Processor: {LEGAL_CONFIG.companyName}
          </p>
        </div>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-2">1. Controller & Processor Roles</h2>
          <p>
            When an educational institution or organization uses FocusMate AI's Classroom & Organization workspace, the Institution acts as the{' '}
            <strong>Data Controller</strong> and {LEGAL_CONFIG.companyName} acts as the <strong>Data Processor</strong>, processing student
            study metrics strictly under institutional instructions and user consent.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-2">2. Data Collection, K-Anonymity & Retention</h2>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>Webcam video and 468 facial landmarks run 100% in browser RAM and are never transmitted or stored.</li>
            <li>Classroom cohort analytics enforce <strong>K-Anonymity (K ≥ 5)</strong> to prevent single-student re-identification.</li>
            <li>Client error logs purge after 30 days, cached AI Coach reports purge after 90 days, and user records delete immediately on account deletion.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-2">3. Access Control & Security</h2>
          <p>
            FocusMate AI enforces Argon2/PBKDF2 password hashing, HttpOnly rotating JWT cookies, strict server-side IDOR ownership checks
            (including multi-profile isolation), Fernet encryption for external calendar OAuth tokens, and immutable audit logging for staff access.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-2">4. Data Breach Response</h2>
          <p>
            In the event of a confirmed security breach impacting institutional data, FocusMate AI will contain affected credentials immediately
            and notify the Data Controller within <strong>72 hours</strong> with incident scope and remediation details.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-2">5. GDPR, FERPA & Legal Review</h2>
          <p>
            These terms align with GDPR data minimization, portability, and erasure principles, and support U.S. FERPA "School Official"
            institutional workflows when authorized in writing. Institutions should have legal counsel review and countersign prior to formal onboarding.
          </p>
        </section>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 font-mono text-xs text-cyan-300">
          DPO / Institutional Onboarding Contact: {LEGAL_CONFIG.dpoEmail} • {LEGAL_CONFIG.registeredAddress}
        </div>
      </main>
    </div>
  );
}
