import React from 'react';
import { Link } from 'react-router-dom';
import { LEGAL_CONFIG } from '../../content/legal/config';

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#05060f] text-slate-100 flex flex-col font-sans">
      <header className="border-b border-cyan-500/10 bg-slate-950/80 backdrop-blur-md px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-cyan-400 font-bold hover:text-cyan-300">
            <span>←</span>
            <span>Back to Home</span>
          </Link>
          <span className="text-xs font-mono text-cyan-400">ABOUT FOCUSMATE</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12 flex-1 text-sm text-slate-300 space-y-6 leading-relaxed">
        <h1 className="text-3xl font-extrabold text-white mb-2">About FocusMate AI</h1>
        <p className="text-slate-400 text-sm mb-6">
          "Your AI study mate that keeps you awake and focused."
        </p>

        <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-2">Our Mission</h2>
        <p>
          Students today face unprecedented digital distractions, irregular sleep schedules, and academic burnout.
          Many existing productivity solutions rely either on rigid site blockers or invasive proctoring software that records your private room and uploads your webcam footage to third-party cloud servers.
        </p>
        <p>
          FocusMate AI was built on a radically different principle: <strong>privacy-first computer vision</strong>.
          We prove that high-precision attention and drowsiness detection can run 100% on the student's own computer using WebAssembly, without a single byte of video ever leaving the browser.
        </p>

        <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-2 mt-8">Open Architecture</h2>
        <p>
          FocusMate AI combines Google MediaPipe Face Landmarker, React, Tailwind CSS, Framer Motion, and a lightweight Django REST backend.
          We provide students with deterministic chronotype focus heatmaps, adaptive Pomodoro breaks, and private weekly study plans.
        </p>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-400 mt-6">
          Headquartered in Dhaka, Bangladesh • Operating globally under privacy-first design principles.
        </div>
      </main>
    </div>
  );
}
