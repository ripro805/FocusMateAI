import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { LEGAL_CONFIG } from '../../content/legal/config';
import { submitFeedback } from '../../api/auth';

export default function ContactPage() {
  const [category, setCategory] = useState('other');
  const [message, setMessage] = useState('');
  const [statusState, setStatusState] = useState(null); // 'submitting', 'success', 'error'

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim() || message.length < 5) return;

    setStatusState('submitting');
    try {
      await submitFeedback({
        category,
        message,
        app_version: '1.0.0',
      });
      setStatusState('success');
      setMessage('');
    } catch {
      setStatusState('error');
    }
  };

  return (
    <div className="min-h-screen bg-[#05060f] text-slate-100 flex flex-col font-sans">
      <header className="border-b border-cyan-500/10 bg-slate-950/80 backdrop-blur-md px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-cyan-400 font-bold hover:text-cyan-300">
            <span>←</span>
            <span>Back to Home</span>
          </Link>
          <span className="text-xs font-mono text-cyan-400">CONTACT & SUPPORT</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12 flex-1 text-sm text-slate-300 space-y-8 leading-relaxed">
        <div>
          <h1 className="text-3xl font-extrabold text-white mb-2">Contact & Inquiries</h1>
          <p className="text-xs font-mono text-slate-400">
            Reach out to our engineering, support, or security teams.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <h2 className="text-base font-bold text-white">Direct Communication</h2>
            <div className="space-y-3 text-xs">
              <p>
                <span className="text-slate-400">General & Student Support:</span> <br />
                <a href={`mailto:${LEGAL_CONFIG.supportEmail}`} className="text-cyan-400 font-mono hover:underline">{LEGAL_CONFIG.supportEmail}</a>
              </p>
              <p>
                <span className="text-slate-400">Privacy & DPO Inquiries:</span> <br />
                <a href={`mailto:${LEGAL_CONFIG.privacyEmail}`} className="text-cyan-400 font-mono hover:underline">{LEGAL_CONFIG.privacyEmail}</a>
              </p>
              <p>
                <span className="text-slate-400">Security Vulnerability Disclosures:</span> <br />
                <a href={`mailto:${LEGAL_CONFIG.contactEmail}`} className="text-cyan-400 font-mono hover:underline">{LEGAL_CONFIG.contactEmail}</a>
              </p>
              <p>
                <span className="text-slate-400">Entity & Registered Address:</span> <br />
                <span className="text-slate-200">{LEGAL_CONFIG.companyName} — {LEGAL_CONFIG.registeredAddress}</span>
              </p>
              <p>
                <span className="text-slate-400">Website & Source:</span> <br />
                <a href={LEGAL_CONFIG.website} target="_blank" rel="noopener noreferrer" className="text-cyan-400 font-mono hover:underline">{LEGAL_CONFIG.website}</a>
              </p>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <h2 className="text-base font-bold text-white">Send Instant Message</h2>
            {statusState === 'success' ? (
              <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-emerald-300 text-xs">
                Thank you! Your message has been transmitted to our team.
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white focus:border-cyan-400 outline-none"
                  >
                    <option value="bug">Bug Report</option>
                    <option value="feature">Feature Request</option>
                    <option value="praise">Praise & Feedback</option>
                    <option value="other">General Question</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Message</label>
                  <textarea
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How can we help you study better?"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white focus:border-cyan-400 outline-none resize-none"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={statusState === 'submitting'}
                  className="w-full py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold transition disabled:opacity-50"
                >
                  {statusState === 'submitting' ? 'Submitting...' : 'Send Message'}
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
