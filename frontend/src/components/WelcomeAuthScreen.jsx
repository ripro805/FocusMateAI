import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, ListTodo, Headphones } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSync } from '../context/SyncContext';
import { useI18n } from '../i18n/I18nContext';
import { FocusMateLogo } from './FocusMateLogo';

const DEMO_ACCOUNTS = import.meta.env.DEV
  ? [
      { name: 'Alex Morgan', email: 'alex.morgan@demo.focusmate.local', badge: 'High Focus · 88%+' },
      { name: 'Sarah Johnson', email: 'sarah.johnson@demo.focusmate.local', badge: 'Average · 74%' },
      { name: 'Daniel Smith', email: 'daniel.smith@demo.focusmate.local', badge: 'Distracted · 54%' },
      { name: 'Emma Wilson', email: 'emma.wilson@demo.focusmate.local', badge: 'Night Owl · 83%' },
      { name: 'Ryan Cooper', email: 'ryan.cooper@demo.focusmate.local', badge: 'Improving · 52→85%' },
    ]
  : [];

export default function WelcomeAuthScreen({ onLanguageChange }) {
  const { login, register } = useAuth();
  const { guestCount, importGuestData } = useSync();
  const { locale, setLocale } = useI18n();
  const isBn = locale === 'bn';

  const [phase, setPhase] = useState('reveal'); // 'reveal' -> 'auth'
  const [cursorOffset, setCursorOffset] = useState({ x: 0, y: 0 });
  const [mode, setMode] = useState('login');

  useEffect(() => {
    if (phase !== 'reveal') return;
    const timer = setTimeout(() => setPhase('auth'), 2800);
    return () => clearTimeout(timer);
  }, [phase]);

  const handleRevealMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 28;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 28;
    setCursorOffset({ x, y });
  };
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [ageConfirmed, setAgeConfirmed] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const [activePillar, setActivePillar] = useState(0);

  const pillars = [
    {
      Icon: ShieldCheck,
      title: isBn ? 'সম্পূর্ণ প্রাইভেট' : 'Zero Video Upload',
      sub: isBn ? 'ভিডিও কখনো ব্রাউজারের বাইরে যায় না' : 'Vision stays in browser RAM',
      detail: isBn
        ? 'ক্যামেরার প্রতিটি ফ্রেম আপনার ব্রাউজারেই প্রসেস হয়ে সাথে সাথে মুছে যায়।'
        : 'Every webcam frame is processed locally in WebAssembly RAM and immediately dropped.',
    },
    {
      Icon: ListTodo,
      title: isBn ? 'স্মার্ট প্ল্যানার' : 'Tasks & Calendar',
      sub: isBn ? 'কানবান ও Google Calendar সিঙ্ক' : 'Kanban & Calendar Sync',
      detail: isBn
        ? 'সাবটাস্ক, কানবান বোর্ড এবং AI স্মার্ট শিডিউলের সাথে Google Calendar সিঙ্ক।'
        : 'Break goals into subtasks, plan Kanban boards, and sync AI schedules with Google Calendar.',
    },
    {
      Icon: Headphones,
      title: isBn ? 'ফোকাস অডিও' : 'Ambient Engine',
      sub: isBn ? '১১টি সাউন্ড ও পোমোডোরো' : '11 soundscapes & Pomodoro',
      detail: isBn
        ? 'বৃষ্টি, ফরেস্ট বা হোয়াইট নয়েজের সাথে রিদমিক পোমোডোরো টাইমারে পড়াশোনা করুন।'
        : 'Mix rain, forest, or brown noise alongside rhythmic Pomodoro focus and break cycles.',
    },
  ];

  const toggleLanguage = () => {
    const next = isBn ? 'en' : 'bn';
    setLocale(next);
    if (onLanguageChange) onLanguageChange(next);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email, password });
      } else {
        await register({
          email,
          password,
          displayName,
          language: locale,
          ageConfirmed,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Dhaka',
        });
      }
      if (guestCount > 0) {
        await importGuestData().catch(() => {});
      }
    } catch (err) {
      if (err.fields && Object.keys(err.fields).length > 0) {
        setFieldErrors(err.fields);
        setErrorMsg(isBn ? 'অনুগ্রহ করে চিহ্নিত তথ্যগুলো ঠিক করুন।' : 'Please correct the highlighted fields.');
      } else {
        setErrorMsg(err.message || (isBn ? 'লগইন ব্যর্থ হয়েছে। আবার চেষ্টা করুন।' : 'Authentication failed. Please try again.'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoLogin = async (demoEmail) => {
    setErrorMsg('');
    setFieldErrors({});
    setEmail(demoEmail);
    setPassword('DemoFocus!2026');
    setIsSubmitting(true);
    try {
      await login({ email: demoEmail, password: 'DemoFocus!2026' });
    } catch (err) {
      setErrorMsg(err.message || (isBn ? 'ডেমো লগইন ব্যর্থ হয়েছে।' : 'Demo sign-in failed.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onMouseMove={phase === 'reveal' ? handleRevealMove : undefined}
      className="min-h-screen bg-[#05060f] text-slate-100 flex flex-col justify-between relative overflow-hidden px-4 py-6"
    >
      {/* Subtle Ambient Glows */}
      <div
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[720px] h-[420px] rounded-full bg-cyan-500/15 blur-[130px] transition-transform duration-300"
        style={{ transform: `translate(calc(-50% + ${cursorOffset.x}px), ${cursorOffset.y}px)` }}
      />
      <div className="pointer-events-none absolute bottom-0 right-10 w-[420px] h-[320px] rounded-full bg-indigo-600/10 blur-[120px]" />

      {/* Top Minimal Utility Bar */}
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between relative z-10">
        <Link to="/" className="text-xs font-mono text-slate-400 hover:text-cyan-300 transition">
          ← {isBn ? 'হোম পেজ' : 'Back to Home'}
        </Link>
        <div className="flex items-center gap-2">
          {phase === 'auth' && (
            <button
              type="button"
              onClick={() => setPhase('reveal')}
              className="px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-800 hover:border-cyan-500/40 text-[11px] font-mono text-slate-400 hover:text-cyan-300 transition"
            >
              ✨ {isBn ? 'ইন্ট্রো' : 'Replay Intro'}
            </button>
          )}
          <button
            type="button"
            onClick={toggleLanguage}
            className="px-3 py-1 rounded-lg bg-slate-900/90 border border-slate-700 hover:border-cyan-400 text-xs font-mono text-cyan-300 transition"
          >
            {isBn ? 'English' : 'বাংলা'}
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {phase === 'reveal' ? (
          <motion.div
            key="welcome-reveal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.45 }}
            onClick={() => setPhase('auth')}
            className="flex-1 flex flex-col items-center justify-center text-center relative z-10 cursor-pointer select-none py-12"
          >
            {/* Expanding Radar Rings */}
            <div className="relative flex items-center justify-center mb-8">
              <motion.div
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: [0.9, 1.45, 0.9], opacity: [0.35, 0.08, 0.35] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute w-44 h-44 rounded-full border border-cyan-400/30"
              />
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: [1.05, 1.75, 1.05], opacity: [0.2, 0.04, 0.2] }}
                transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute w-56 h-56 rounded-full border border-indigo-400/25"
              />

              <motion.div
                style={{ transform: `translate(${cursorOffset.x * 0.35}px, ${cursorOffset.y * 0.35}px)` }}
                className="transition-transform duration-150"
              >
                <FocusMateLogo size="xl" showWordmark={false} animated layoutId="focusmate-brand-logo" />
              </motion.div>
            </div>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.5 }}
              className="text-4xl sm:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-cyan-300 via-sky-200 to-indigo-300 bg-clip-text text-transparent"
            >
              FocusMate AI
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45, duration: 0.5 }}
              className="mt-3 text-sm sm:text-base text-slate-300 max-w-md"
            >
              {isBn
                ? 'মনোযোগ ধরে রাখুন, সজাগ থাকুন — শতভাগ অন-ডিভাইস গোপনীয়তা।'
                : 'Stay Focused. Stay Awake. 100% On-Device Privacy.'}
            </motion.p>

            {/* Animated progress bar + Enter button */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.65 }}
              className="mt-8 flex flex-col items-center gap-3"
            >
              <div className="w-48 h-1 rounded-full bg-slate-800 overflow-hidden">
                <motion.div
                  initial={{ width: '0%' }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 2.7, ease: 'easeInOut' }}
                  className="h-full bg-gradient-to-r from-cyan-400 to-indigo-500"
                />
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPhase('auth');
                }}
                className="px-5 py-2 rounded-full bg-slate-900/90 border border-cyan-500/40 hover:border-cyan-400 text-xs font-mono text-cyan-300 transition hover:scale-105"
              >
                {isBn ? 'এখনই প্রবেশ করুন →' : 'Continue to Sign In →'}
              </button>
            </motion.div>
          </motion.div>
        ) : (
          /* Main Centered Welcome & Auth Card */
          <motion.div
            key="welcome-auth"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center my-auto py-8 relative z-10"
          >
        {/* Left: Brand Reveal, Side Image & Interactive Pillars */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="lg:col-span-6 space-y-5 text-center lg:text-left"
        >
          <div className="flex justify-center lg:justify-start">
            <FocusMateLogo size="lg" animated layoutId="focusmate-brand-logo" />
          </div>

          <div className="relative rounded-2xl overflow-hidden border border-cyan-500/25 bg-slate-900/90 shadow-xl group">
            <img
              src="/images/auth-focus.jpg"
              alt="Focused Night Study Session"
              className="w-full h-56 sm:h-64 object-cover opacity-80 group-hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#05060f] via-[#05060f]/55 to-transparent" />
            <div className="absolute inset-x-4 bottom-4 text-left space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-snug">
                {isBn ? (
                  <>
                    মনোযোগ ধরে রাখুন,{' '}
                    <span className="bg-gradient-to-r from-cyan-400 to-indigo-400 bg-clip-text text-transparent">
                      সজাগ ও কার্যকর থাকুন।
                    </span>
                  </>
                ) : (
                  <>
                    Stay Focused.{' '}
                    <span className="bg-gradient-to-r from-cyan-400 to-indigo-400 bg-clip-text text-transparent">
                      Master Your Study Flow.
                    </span>
                  </>
                )}
              </h1>
              <p className="text-xs text-slate-300 leading-relaxed">
                {pillars[activePillar].detail}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-left text-xs">
            {pillars.map((item, idx) => {
              const PillarIcon = item.Icon;
              return (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => setActivePillar(idx)}
                  className={`group p-3 rounded-xl border text-left transition ${
                    activePillar === idx
                      ? 'bg-cyan-500/15 border-cyan-400/50 shadow-[0_0_12px_rgba(34,211,238,0.2)]'
                      : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="text-cyan-300 font-bold mb-0.5 flex items-center gap-1.5">
                    <PillarIcon className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform" />
                    <span>{item.title}</span>
                  </div>
                  <div className="text-slate-400 text-[11px]">{item.sub}</div>
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Right: Login / Register Card */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08 }}
          className="lg:col-span-6 w-full max-w-md mx-auto rounded-2xl border border-cyan-500/25 bg-slate-900/85 backdrop-blur-xl p-6 shadow-2xl shadow-cyan-950/40"
        >
          <div className="flex rounded-xl bg-slate-950/80 p-1 border border-slate-800 mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg('');
              }}
              className={`flex-1 py-2 rounded-lg text-xs font-bold transition ${
                mode === 'login' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {isBn ? 'প্রবেশ করুন (Sign In)' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg('');
              }}
              className={`flex-1 py-2 rounded-lg text-xs font-bold transition ${
                mode === 'register' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {isBn ? 'নতুন অ্যাকাউন্ট' : 'Create Account'}
            </button>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-300 text-xs">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {isBn ? 'আপনার নাম' : 'Display Name'}
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={isBn ? 'যেমন: রিফাত ইসলাম' : 'e.g. Alex Morgan'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 focus:border-cyan-400 focus:outline-none text-sm text-white"
                />
                {fieldErrors.display_name && <p className="text-xs text-rose-400 mt-1">{fieldErrors.display_name}</p>}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                {isBn ? 'ইমেইল ঠিকানা' : 'Email Address'}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 focus:border-cyan-400 focus:outline-none text-sm text-white"
              />
              {fieldErrors.email && <p className="text-xs text-rose-400 mt-1">{fieldErrors.email}</p>}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-300">
                  {isBn ? 'পাসওয়ার্ড' : 'Password'}
                </label>
                {mode === 'login' && (
                  <Link to="/forgot-password" className="text-[11px] text-cyan-400 hover:underline">
                    {isBn ? 'ভুলে গেছেন?' : 'Forgot?'}
                  </Link>
                )}
              </div>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 focus:border-cyan-400 focus:outline-none text-sm text-white"
              />
              {fieldErrors.password && <p className="text-xs text-rose-400 mt-1">{fieldErrors.password}</p>}
            </div>

            {mode === 'register' && (
              <label className="flex items-start gap-2 text-xs text-slate-400 pt-1">
                <input
                  type="checkbox"
                  checked={ageConfirmed}
                  onChange={(e) => setAgeConfirmed(e.target.checked)}
                  required
                  className="mt-0.5 accent-cyan-400"
                />
                <span>
                  {isBn
                    ? 'আমি নিশ্চিত করছি যে আমার বয়স অন্তত ১৩ বছর (অথবা অভিভাবকের অনুমতি রয়েছে)।'
                    : 'I confirm I am at least 13 years old (or have parental consent).'}
                </span>
              </label>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 rounded-xl font-bold text-sm bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 hover:brightness-110 active:scale-[0.99] transition shadow-lg shadow-cyan-500/25 disabled:opacity-50"
            >
              {isSubmitting
                ? isBn
                  ? 'অপেক্ষা করুন...'
                  : 'Signing in...'
                : mode === 'login'
                ? isBn
                  ? 'ককপিটে প্রবেশ করুন →'
                  : 'Enter Cockpit →'
                : isBn
                ? 'অ্যাকাউন্ট তৈরি করুন →'
                : 'Create Account →'}
            </button>
          </form>

          {import.meta.env.DEV && mode === 'login' && DEMO_ACCOUNTS.length > 0 && (
            <div className="mt-4 pt-3.5 border-t border-slate-800/80">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-400/90 mb-2">
                {isBn ? 'ডেমো অ্যাকাউন্ট (Dev Only)' : 'Demo Accounts (Dev Only)'}
              </p>
              <div className="grid grid-cols-1 gap-1.5 max-h-36 overflow-y-auto pr-1">
                {DEMO_ACCOUNTS.map((acct) => (
                  <button
                    key={acct.email}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleDemoLogin(acct.email)}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-800/70 hover:bg-slate-800 border border-slate-700/70 hover:border-cyan-500/40 text-left transition disabled:opacity-50"
                  >
                    <span className="text-xs font-medium text-slate-200 truncate">{acct.name}</span>
                    <span className="text-[10px] text-cyan-300/90 shrink-0 ml-2">{acct.badge}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Legal Footer */}
      <div className="max-w-5xl w-full mx-auto text-center text-[11px] text-slate-500 relative z-10">
        <Link to="/privacy" className="hover:text-cyan-400">
          {isBn ? 'গোপনীয়তা নীতি' : 'Privacy'}
        </Link>
        {' • '}
        <Link to="/terms" className="hover:text-cyan-400">
          {isBn ? 'শর্তাবলী' : 'Terms'}
        </Link>
        {' • '}
        <Link to="/dpa" className="hover:text-cyan-400">
          DPA
        </Link>
      </div>
    </div>
  );
}
