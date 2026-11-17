import React from 'react';
import { Link } from 'react-router-dom';
import { LEGAL_CONFIG } from '../../content/legal/config';

export default function SafetyPage() {
  const { helpline } = LEGAL_CONFIG;

  return (
    <div className="min-h-screen bg-[#05060f] text-slate-100 flex flex-col font-sans">
      <header className="border-b border-cyan-500/10 bg-slate-950/80 backdrop-blur-md px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-cyan-400 font-bold hover:text-cyan-300">
            <span>←</span>
            <span>Back to Home</span>
          </Link>
          <span className="text-xs font-mono px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
            STUDENT WELLNESS & SAFETY
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12 flex-1 text-sm text-slate-300 space-y-8 leading-relaxed">
        <div>
          <h1 className="text-3xl font-extrabold text-white mb-2">Student Health, Safety & Wellness</h1>
          <p className="text-xs font-mono text-slate-400">
            Guidance on healthy study ergonomics, mental well-being, and crisis support.
          </p>
        </div>

        {/* Medical Device Disclaimer Card */}
        <div className="p-6 rounded-2xl bg-amber-950/20 border border-amber-500/30 space-y-2">
          <h2 className="text-base font-bold text-amber-300 flex items-center gap-2">
            <span>⚠️</span>
            <span>Not a Medical Device (Important Disclaimer)</span>
          </h2>
          <p className="text-xs text-amber-200/90 leading-relaxed">
            FocusMate AI is an educational productivity tool designed to help students notice when they lose focus or get sleepy during self-study.
            It is <strong>NOT</strong> a certified medical diagnostic device. It cannot diagnose or treat sleep disorders, narcolepsy, insomnia, ADHD, clinical depression, or visual impairment.
            If you experience chronic exhaustion, consult a qualified healthcare professional.
          </p>
        </div>

        {/* Mental Health Crisis Support Card */}
        <div className="p-6 rounded-2xl bg-rose-950/20 border border-rose-500/30 space-y-4">
          <h2 className="text-base font-bold text-rose-300 flex items-center gap-2">
            <span>❤️</span>
            <span>Mental Health & Crisis Helplines</span>
          </h2>
          <p className="text-xs text-rose-200/90">
            Academic pressure, exams, and isolation can feel overwhelming. If you or a friend are feeling distressed, hopeless, or having thoughts of self-harm, please reach out to caring, trained counselors immediately.
          </p>
          <div className="p-4 rounded-xl bg-slate-900 border border-rose-500/20 text-xs space-y-2">
            <p className="font-bold text-white">{helpline.name} ({helpline.description})</p>
            <p>Operating Hours: <span className="text-rose-300">{helpline.hours}</span></p>
            <p>Helpline Call: <a href={`tel:${helpline.phone}`} className="text-cyan-400 font-mono font-bold hover:underline">{helpline.phone}</a></p>
            <p>Website: <a href={helpline.website} target="_blank" rel="noopener noreferrer" className="text-cyan-400 underline">{helpline.website}</a></p>
            <p className="text-slate-400 pt-2 border-t border-slate-800">
              International / Outside Bangladesh: <a href={helpline.globalDirectory} target="_blank" rel="noopener noreferrer" className="text-cyan-400 underline">Befrienders Worldwide International Directory</a>
            </p>
          </div>
        </div>

        {/* Study Ergonomics Section */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-2">Healthy Study Habits & Ergonomics</h2>
          <ul className="list-disc pl-6 space-y-3 text-xs sm:text-sm">
            <li><strong>The 20-20-20 Rule:</strong> Every 20 minutes of screen study, look at an object 20 feet away for at least 20 seconds to prevent digital eye strain.</li>
            <li><strong>Pomodoro Breaks:</strong> Take a 5-minute break away from screens every 25 minutes. Stand up, stretch, and hydrate.</li>
            <li><strong>Ambient Lighting:</strong> Ensure your study desk has balanced ambient light so your webcam functions properly and your eyes are not strained by screen glare.</li>
            <li><strong>Sleep Hygiene:</strong> Avoid pulling all-nighters before major exams. Sleep is essential for long-term memory consolidation.</li>
          </ul>
        </section>
      </main>
    </div>
  );
}
