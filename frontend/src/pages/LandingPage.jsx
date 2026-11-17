import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useI18n, useT } from '../i18n/I18nContext';

export default function LandingPage() {
  const { lang, setLang } = useI18n();
  const t = useT();
  const [activeFaq, setActiveFaq] = useState(null);

  const isBn = lang === 'bn';

  const steps = [
    {
      num: '01',
      title: isBn ? 'ক্যামেরা চালু করুন' : 'Start Camera',
      desc: isBn
        ? 'ব্রাউজারেই তাৎক্ষণিকভাবে শুরু করুন। কোনো ভিডিও বা ছবি কোথাও আপলোড হয় না।'
        : 'Open the app in any modern browser. Zero video or images leave your machine.',
      icon: '📷',
    },
    {
      num: '02',
      title: isBn ? '১০০% লোকাল এআই ডিটেকশন' : '100% On-Device AI',
      desc: isBn
        ? 'মিডিয়াপাইপ ফেস ল্যান্ডমার্কার সরাসরি আপনার ডিভাইসের CPU/GPU তে কাজ করে।'
        : 'MediaPipe WebAssembly models run client-side in RAM. Dropped frame by frame.',
      icon: '🧠',
    },
    {
      num: '03',
      title: isBn ? 'স্মার্ট ও মৃদু অ্যালার্ট' : 'Gentle Smart Alerts',
      desc: isBn
        ? 'চোখ বন্ধ বা মনোযোগ হারালে মৃদু সুর বা ভয়েস অ্যালার্ট দিয়ে ফিরিয়ে আনে।'
        : 'Subtle sound & visual cues gently nudge you when drowsy or distracted.',
      icon: '🔔',
    },
    {
      num: '04',
      title: isBn ? 'পমোডোরো ও অ্যানালিটিক্স' : 'Pomodoro & Deep Stats',
      desc: isBn
        ? 'ক্রোনো-টাইপ হিটম্যাপ ও পার্সোনালাইজড ফোকাস স্কোর দিয়ে পড়াশোনার উন্নতি ট্র্যাক করুন।'
        : 'Understand your peak study hours with 24-hr chronotype focus heatmaps.',
      icon: '📊',
    },
    {
      num: '05',
      title: isBn ? 'প্রাইভেট এআই স্টাডি কোচ' : 'Private AI Study Coach',
      desc: isBn
        ? 'শুধুমাত্র অনুমোদিত সংখ্যার ওপর ভিত্তি করে তৈরি সাপ্তাহিক স্টাডি রুটিন।'
        : 'Actionable weekly plans tailored to your focus rhythms without privacy compromise.',
      icon: '🚀',
    },
  ];

  const faqs = [
    {
      q: isBn ? 'আমার ভিডিও কি সার্ভারে যায়?' : 'Is my webcam video sent to your servers?',
      a: isBn
        ? 'কখনোই না! এটি ফোকাসমেট এআই এর প্রধান অঙ্গীকার। সকল ফেসিয়াল ডিটেকশন আপনার ব্রাউজারের ভেতর মেমরিতে চলে এবং প্রতিটি ফ্রেম প্রসেস হওয়ার সাথে সাথে মুছে ফেলা হয়।'
        : 'NEVER. This is our non-negotiable core privacy promise. Every frame is processed directly inside your browser WebAssembly sandbox and immediately dropped from memory.',
    },
    {
      q: isBn ? 'ফোকাসমেট এআই কি বিনামূল্যে ব্যবহার করা যায়?' : 'Is FocusMate AI free to use?',
      a: isBn
        ? 'হ্যাঁ! শিক্ষার্থী এবং স্ব-শিক্ষার্থীদের জন্য কোর স্টাডি ট্র্যাকিং, লোকাল অ্যালার্ট, এবং অ্যানালিটিক্স সম্পূর্ণ ফ্রি।'
        : 'Yes! Core study tracking, real-time attention alerts, Pomodoro timer, and analytics are completely free for students.',
    },
    {
      q: isBn ? 'ইন্টারনেট ছাড়া বা অফলাইনে কি কাজ করবে?' : 'Does it work offline without internet?',
      a: isBn
        ? 'হ্যাঁ! ফোকাসমেট এআই একটি সম্পূর্ণ PWA (প্রগ্রেসিভ ওয়েব অ্যাপ)। ইনস্টল করার পর অফলাইনেও ডিটেকশন ও টাইমার নিরবচ্ছিন্নভাবে চলবে।'
        : 'Yes! FocusMate AI is an installable PWA. Once models are cached, detection, timers, and local analytics work 100% offline.',
    },
    {
      q: isBn ? 'এটি কি মেডিকেল ডায়াগনস্টিক টুল?' : 'Is FocusMate AI a medical device?',
      a: isBn
        ? 'না। এটি পড়াশোনায় মনোযোগ ধরে রাখার জন্য একটি সাধারণ স্টাডি অ্যাসিস্ট্যান্ট। এটি নারকোলেপ্সি বা স্লিপ অ্যাপনিয়া জাতীয় কোনো মেডিকেল ডায়াগনসিসের জন্য তৈরি নয়।'
        : 'No. FocusMate AI is purely an educational productivity and study tool. It is not a medical diagnostic device.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#05060f] text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Top Navigation */}
      <header className="border-b border-cyan-500/10 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <span className="text-xl">🎯</span>
            </div>
            <div>
              <span className="font-heading font-extrabold text-xl tracking-wider text-cyan-400">FOCUSMATE</span>
              <span className="text-xs ml-1.5 px-2 py-0.5 rounded-full bg-cyan-950 border border-cyan-500/30 text-cyan-300 font-mono">AI</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Language Switcher */}
            <button
              onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-cyan-400 text-xs font-mono text-cyan-300 transition"
              title="Toggle Language"
            >
              {lang === 'bn' ? 'English' : 'বাংলা'}
            </button>

            {/* Launch App Button */}
            <Link
              to="/app"
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-sm shadow-lg shadow-cyan-500/25 transition-all transform hover:-translate-y-0.5"
            >
              {isBn ? 'স্টাডি অ্যাপ খুলুন' : 'Launch Cockpit'} →
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section with Animated Orb */}
      <section className="relative overflow-hidden pt-20 pb-28 px-6">
        {/* Background Glowing Aura Orbs */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-tr from-cyan-500/15 to-blue-600/10 rounded-full blur-[120px] pointer-events-none animate-pulse" />
        <div className="absolute top-1/4 right-1/4 w-[350px] h-[350px] bg-indigo-500/10 rounded-full blur-[90px] pointer-events-none" />

        <div className="max-w-5xl mx-auto text-center relative z-10">
          {/* Privacy Pill */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900/90 border border-cyan-500/30 shadow-inner mb-6 text-xs font-mono text-cyan-300"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>{isBn ? '১০০% ক্লায়েন্ট-সাইড প্রাইভেসি • ক্যামেরা ডাটা বাইরে যায় না' : '100% Client-Side Vision • Zero Video Uploads'}</span>
          </motion.div>

          {/* Main Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-white mb-6 leading-tight"
          >
            {isBn ? (
              <>
                পড়াশোনায় মনোযোগ ধরে রাখুন, <br />
                <span className="bg-gradient-to-r from-cyan-400 via-sky-300 to-blue-500 bg-clip-text text-transparent">
                  ক্লান্তিকে বলুন বিদায়।
                </span>
              </>
            ) : (
              <>
                Your AI Study Mate That <br />
                <span className="bg-gradient-to-r from-cyan-400 via-sky-300 to-blue-500 bg-clip-text text-transparent">
                  Keeps You Focused.
                </span>
              </>
            )}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            {isBn
              ? 'ওয়েবক্যাম দিয়ে রিয়েল-টাইম ফোকাস ও ঘুমভাব শনাক্তকরণ। কোনো ভিডিও কোথাও পাঠানো হয় না। স্মার্ট অ্যালার্ট ও ডিপ স্টাডি অ্যানালিটিক্স।'
              : 'Real-time in-browser attention and drowsiness detection for students. Video NEVER leaves your device. Smart alerts, Pomodoro rhythms, and AI coaching.'}
          </motion.p>

          {/* Action CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link
              to="/app"
              className="w-full sm:w-auto px-8 py-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-base shadow-xl shadow-cyan-500/25 transition-all transform hover:-translate-y-1 flex items-center justify-center gap-2"
            >
              <span>{isBn ? 'পড়াশোনা শুরু করুন (ফ্রি ও প্রাইভেট)' : 'Start Studying Now (Free & Private)'}</span>
              <span className="text-lg">→</span>
            </Link>
            <a
              href="#how-it-works"
              className="w-full sm:w-auto px-6 py-4 rounded-xl bg-slate-900/80 border border-slate-700 hover:border-cyan-400/50 text-slate-300 hover:text-white font-medium text-base transition-colors"
            >
              {isBn ? 'কীভাবে কাজ করে?' : 'How It Works'}
            </a>
          </motion.div>
        </div>
      </section>

      {/* 5-Step Walkthrough Section */}
      <section id="how-it-works" className="py-20 px-6 border-t border-slate-800/80 bg-slate-950/40">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-xs font-mono text-cyan-400 tracking-widest uppercase">
              {isBn ? 'সরল ও নিরাপদ' : 'Simple & Safe'}
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-2">
              {isBn ? '৫টি ধাপে ফোকাসমেট এআই' : 'How FocusMate AI Works'}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
            {steps.map((s, idx) => (
              <motion.div
                key={idx}
                whileHover={{ y: -6 }}
                className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-cyan-500/40 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-2xl">{s.icon}</span>
                    <span className="text-xs font-mono font-bold text-cyan-500">{s.num}</span>
                  </div>
                  <h3 className="font-bold text-white text-base mb-2">{s.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{s.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy Guarantee Shield Section */}
      <section className="py-20 px-6 border-t border-slate-800/80">
        <div className="max-w-4xl mx-auto rounded-3xl bg-gradient-to-b from-cyan-950/30 to-slate-900/80 border border-cyan-500/20 p-8 sm:p-12 text-center relative overflow-hidden">
          <div className="inline-flex p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-3xl mb-6">
            🛡️
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-4">
            {isBn ? 'আমাদের ১০০% গোপনীয়তার অঙ্গীকার' : 'Our 100% Privacy Guarantee'}
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto mb-8 leading-relaxed">
            {isBn
              ? 'আমরা বিশ্বাস করি ছাত্র-ছাত্রীদের পড়াশোনার পরিবেশ নজরদারিমুক্ত হওয়া উচিত। তাই ফোকাসমেট এআই-তে ওয়েবক্যামের ভিডিও আপনার ডিভাইস ছেড়ে কখনোই বের হয় না। কোনো ভিডিও বা ছবি কোনো সার্ভারে সেভ করা হয় না।'
              : 'We believe study tools should empower students without invasive surveillance. FocusMate AI processes your camera in-browser only. Zero frames are ever uploaded.'}
          </p>

          <Link
            to="/privacy"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 font-mono text-xs transition"
          >
            <span>{isBn ? 'সম্পূর্ণ ডেটা ইনভেন্টরি ও প্রাইভেসি পলিসি পড়ুন' : 'Read Full Privacy Policy & Data Inventory'}</span>
            <span>→</span>
          </Link>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 px-6 border-t border-slate-800/80 bg-slate-950/40">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-extrabold text-white">
              {isBn ? 'সাধারণ কিছু প্রশ্ন (FAQ)' : 'Frequently Asked Questions'}
            </h2>
          </div>

          <div className="space-y-4">
            {faqs.map((f, i) => (
              <div
                key={i}
                className="rounded-xl border border-slate-800 bg-slate-900/50 overflow-hidden"
              >
                <button
                  onClick={() => setActiveFaq(activeFaq === i ? null : i)}
                  className="w-full px-6 py-4 text-left font-semibold text-white flex items-center justify-between text-sm sm:text-base"
                >
                  <span>{f.q}</span>
                  <span className="text-cyan-400 font-mono text-lg">{activeFaq === i ? '−' : '+'}</span>
                </button>
                {activeFaq === i && (
                  <div className="px-6 pb-4 text-xs sm:text-sm text-slate-400 border-t border-slate-800/60 pt-3">
                    {f.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Public Footer with Transparency Links */}
      <footer className="mt-auto border-t border-slate-800 bg-slate-950 px-6 py-10 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <span className="font-heading font-bold text-white tracking-wider">FOCUSMATE AI</span>
            <span className="hidden sm:inline text-slate-600">•</span>
            <span>© {new Date().getFullYear()} FocusMate Technologies Ltd.</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 font-mono">
            <Link to="/privacy" className="hover:text-cyan-400 transition">Privacy</Link>
            <Link to="/terms" className="hover:text-cyan-400 transition">Terms</Link>
            <Link to="/safety" className="hover:text-cyan-400 transition">Safety</Link>
            <Link to="/about" className="hover:text-cyan-400 transition">About</Link>
            <Link to="/contact" className="hover:text-cyan-400 transition">Contact</Link>
            <Link to="/open-source" className="hover:text-cyan-400 transition">Open Source</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
