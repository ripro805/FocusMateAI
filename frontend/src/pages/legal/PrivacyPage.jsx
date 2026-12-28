import React from 'react';
import { Link } from 'react-router-dom';
import { LEGAL_CONFIG } from '../../content/legal/config';

export default function PrivacyPage() {
  const dataInventory = [
    {
      category: 'Webcam Video & Images',
      description: 'Raw video stream from the user webcam',
      storedWhere: 'Ephemeral Browser RAM only',
      sentToBackend: 'NEVER (0 Bytes)',
      sentToLlm: 'NEVER (0 Bytes)',
      retention: 'Dropped immediately every video frame (~30ms)',
      purpose: 'Real-time eye-closure and posture landmark detection via WebAssembly',
    },
    {
      category: 'Biometric Face Landmarks',
      description: '468 3D facial coordinate landmarks & iris mesh points',
      storedWhere: 'Ephemeral Browser RAM only',
      sentToBackend: 'NEVER (0 Bytes)',
      sentToLlm: 'NEVER (0 Bytes)',
      retention: 'Dropped immediately after EAR/MAR calculation',
      purpose: 'Calculation of Eye Aspect Ratio (EAR) and Mouth Aspect Ratio (MAR)',
    },
    {
      category: 'Optional On-Device Phone Detection',
      description: 'Bounding boxes and numerical confidence scores for phone detection via EfficientDet-Lite0',
      storedWhere: 'Ephemeral Browser RAM (Aggregate seconds in IndexedDB/PostgreSQL)',
      sentToBackend: 'Aggregate seconds and episode count only (never images or video)',
      sentToLlm: 'Weekly aggregate percentage only (with explicit consent)',
      retention: 'Raw frames dropped immediately (~30ms); session aggregates kept until account deletion',
      purpose: 'Helping students stay focused by gently noting phone usage in webcam view (opt-in only)',
    },
    {
      category: 'Browser Companion Extension',
      description: 'Domain-level eTLD+1 categories (study, mixed, offtask, neutral) during active study sessions only',
      storedWhere: 'Local Extension Storage (Aggregated category seconds in IndexedDB/PostgreSQL)',
      sentToBackend: 'Category seconds and episode counts only (NO domain names, NO URLs, NO browsing history)',
      sentToLlm: 'Weekly aggregate percentages only (with explicit consent)',
      retention: 'Extension local history purged after 30 days; session aggregates kept until account deletion',
      purpose: 'Helping students detect off-task web distractions during study sessions; strictly zero network outbound calls (CSP connect-src none)',
    },
    {
      category: 'Personal Calibration Profile',
      description: 'Personalized numerical thresholds (e.g. baseline EAR=0.29, baseline MAR=0.18)',
      storedWhere: 'IndexedDB (Guest) / PostgreSQL (User)',
      sentToBackend: 'Numerical floats only (never face data)',
      sentToLlm: 'NEVER',
      retention: 'Until user recalculates or deletes account',
      purpose: 'Adapting alerts to user facial geometry so false alarms do not occur',
    },
    {
      category: 'Aggregated Study Metrics',
      description: 'Session duration, total focused seconds, PERCLOS %, break counts',
      storedWhere: 'IndexedDB (Guest) / PostgreSQL (User)',
      sentToBackend: 'Yes, on session completion sync',
      sentToLlm: 'Weekly summary numbers only (with user consent)',
      retention: 'Kept until account deletion',
      purpose: 'Analytics charts, Pomodoro streaks, and weekly focus trends',
    },
    {
      category: 'Account Credentials',
      description: 'Email address, hashed password (Argon2/PBKDF2), display name',
      storedWhere: 'PostgreSQL Database',
      sentToBackend: 'Yes, via TLS 1.3 / HTTPS',
      sentToLlm: 'NEVER (Masked to opaque ID)',
      retention: 'Deleted on account deletion',
      purpose: 'Account authentication, password reset, and device management',
    },
    {
      category: 'Client Errors & Telemetry',
      description: 'Fingerprinted Javascript exceptions and browser OS family',
      storedWhere: 'PostgreSQL Database',
      sentToBackend: 'Yes, deduplicated by hash (No PII)',
      sentToLlm: 'NEVER',
      retention: 'Purged automatically after 30 days',
      purpose: 'Detecting crashes and client-side bugs across devices',
    },
  ];

  return (
    <div className="min-h-screen bg-[#05060f] text-slate-100 flex flex-col font-sans">
      <header className="border-b border-cyan-500/10 bg-slate-950/80 backdrop-blur-md px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-cyan-400 font-bold hover:text-cyan-300">
            <span>←</span>
            <span>Back to Home</span>
          </Link>
          <span className="text-xs font-mono px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300">
            {LEGAL_CONFIG.isDraft ? 'DRAFT FOR LEGAL REVIEW' : 'OFFICIAL POLICY'}
          </span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12 flex-1">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white mb-2">Privacy Policy & Transparency Report</h1>
        <p className="text-sm font-mono text-slate-400 mb-8">
          Last Updated: {LEGAL_CONFIG.lastUpdated} • Entity: {LEGAL_CONFIG.companyName}
        </p>

        {LEGAL_CONFIG.isDraft && (
          <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/30 text-amber-200 text-xs mb-8">
            <strong>Legal Counsel Notice:</strong> This document is in draft status pending formal legal review for {LEGAL_CONFIG.jurisdiction}. All placeholders are strictly audited prior to production release.
          </div>
        )}

        <section className="space-y-6 text-sm text-slate-300 leading-relaxed">
          <h2 className="text-xl font-bold text-white border-b border-slate-800 pb-2">1. Core Privacy Promise</h2>
          <p>
            At FocusMate AI, privacy is an architectural guarantee, not merely a promise in text.
            We use Google MediaPipe Face Landmarker compiled to WebAssembly running directly inside your browser.
            <strong> Your webcam video and facial landmark coordinates never leave your device under any circumstances.</strong>
          </p>

          <h2 className="text-xl font-bold text-white border-b border-slate-800 pb-2 mt-10">2. Comprehensive Data Inventory</h2>
          <p>
            Below is the full data inventory disclosing every category of data processed, where it lives, and its retention lifespan:
          </p>

          <div className="overflow-x-auto my-6">
            <table className="w-full text-left border-collapse border border-slate-800 text-xs">
              <thead>
                <tr className="bg-slate-900 text-cyan-300 border-b border-slate-800">
                  <th className="p-3 border border-slate-800">Category</th>
                  <th className="p-3 border border-slate-800">Where Stored</th>
                  <th className="p-3 border border-slate-800">Sent to Backend?</th>
                  <th className="p-3 border border-slate-800">Sent to AI/LLM?</th>
                  <th className="p-3 border border-slate-800">Retention</th>
                  <th className="p-3 border border-slate-800">Purpose</th>
                </tr>
              </thead>
              <tbody>
                {dataInventory.map((item, idx) => (
                  <tr key={idx} className={idx % 2 === 0 ? 'bg-slate-950/40' : 'bg-slate-900/30'}>
                    <td className="p-3 border border-slate-800 font-semibold text-slate-200">{item.category}</td>
                    <td className="p-3 border border-slate-800 text-slate-300">{item.storedWhere}</td>
                    <td className="p-3 border border-slate-800 font-mono text-emerald-400">{item.sentToBackend}</td>
                    <td className="p-3 border border-slate-800 font-mono text-emerald-400">{item.sentToLlm}</td>
                    <td className="p-3 border border-slate-800 text-slate-400">{item.retention}</td>
                    <td className="p-3 border border-slate-800 text-slate-400">{item.purpose}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 className="text-xl font-bold text-white border-b border-slate-800 pb-2 mt-10">3. Detailed Policy Disclosures</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1.5">
              <h3 className="font-bold text-cyan-300">User Account & Personal Information</h3>
              <p className="text-slate-300">
                We collect your email address, display name, preferred language, timezone, daily focus goal, and hashed password
                to authenticate your account and isolate your study profiles.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1.5">
              <h3 className="font-bold text-cyan-300">Payment Information</h3>
              <p className="text-slate-300">
                Study pass checkouts are processed through SSLCommerz (or configured payment providers). FocusMate AI
                never stores card numbers, PINs, or mobile banking credentials—only transaction IDs, plan entitlements, and receipts.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1.5">
              <h3 className="font-bold text-cyan-300">Calendar Access Permissions</h3>
              <p className="text-slate-300">
                When you connect Google Calendar or Outlook, we request minimum scopes (`calendar.events`, `calendar.readonly`)
                to read availability and sync approved study blocks. OAuth tokens are encrypted at rest on the server and can be revoked anytime.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1.5">
              <h3 className="font-bold text-cyan-300">AI Processing</h3>
              <p className="text-slate-300">
                Attention & drowsiness vision runs 100% on-device via WebAssembly. The optional AI Study Coach is disabled by default
                and only sends anonymized aggregate metrics (never raw video, emails, or real names) after explicit consent.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1.5">
              <h3 className="font-bold text-cyan-300">Data Retention & Account Deletion</h3>
              <p className="text-slate-300">
                Camera frames are discarded every ~30ms. Client error logs purge after 30 days and cached AI Coach reports after 90 days.
                You can export your JSON data or permanently delete your account (cascade-purging all records) anytime in Settings.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1.5">
              <h3 className="font-bold text-cyan-300">Third-Party Services</h3>
              <p className="text-slate-300">
                Infrastructure relies on Neon (PostgreSQL), Upstash (Redis), Vercel (frontend), Render (backend), SMTP email delivery,
                SSLCommerz (payments), Google/Microsoft Calendar APIs (optional), and configured LLM providers (opt-in Coach only).
              </p>
            </div>
          </div>

          <h2 className="text-xl font-bold text-white border-b border-slate-800 pb-2 mt-10">4. Student Rights & Institutional DPA</h2>
          <p>
            You have full control over your study data at all times:
          </p>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong>Data Export:</strong> Export your complete study timeline, sessions, events, and calibration baseline in JSON format at any time from your Account Settings.</li>
            <li><strong>Right to Deletion:</strong> Clicking "Delete Account" instantly purges your user profile, calibration parameters, and all study session records via database CASCADE.</li>
            <li><strong>Guest Mode:</strong> You may use FocusMate AI without creating an account; in guest mode, 100% of your data remains inside your browser's IndexedDB.</li>
            <li><strong>B2B Schools & Institutions:</strong> Review our{' '}
              <Link to="/dpa" className="text-cyan-400 underline hover:text-cyan-300">
                Data Processing Agreement (DPA)
              </Link>{' '}
              for controller/processor roles, K-Anonymity protections, and breach response commitments.
            </li>
          </ul>

          <h2 className="text-xl font-bold text-white border-b border-slate-800 pb-2 mt-10">5. Contacting the Data Protection Officer</h2>
          <p>
            If you have questions regarding our privacy practices or wish to submit a data subject inquiry, contact us at:
          </p>
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 font-mono text-xs text-cyan-300">
            Entity: {LEGAL_CONFIG.companyName} <br />
            Email: {LEGAL_CONFIG.dpoEmail} <br />
            Address: {LEGAL_CONFIG.registeredAddress} <br />
            Website: {LEGAL_CONFIG.website}
          </div>
        </section>
      </main>
    </div>
  );
}
