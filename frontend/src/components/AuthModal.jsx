import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthModal({ isOpen, onClose, defaultMode = 'login', onAuthSuccess }) {
  const { login, register, guestCount, importGuestData } = useAuth();
  const [mode, setMode] = useState(defaultMode); // 'login' or 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [language, setLanguage] = useState('bn');
  const [ageConfirmed, setAgeConfirmed] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showImportPrompt, setShowImportPrompt] = useState(false);

  if (!isOpen) return null;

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
          language,
          ageConfirmed,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Dhaka',
        });
      }

      if (guestCount > 0) {
        setShowImportPrompt(true);
      } else {
        if (onAuthSuccess) onAuthSuccess();
        onClose();
      }
    } catch (err) {
      if (err.fields && Object.keys(err.fields).length > 0) {
        setFieldErrors(err.fields);
        setErrorMsg('Please correct the highlighted errors.');
      } else {
        setErrorMsg(err.message || 'Authentication failed. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const DEMO_ACCOUNTS = import.meta.env.DEV
    ? [
        { name: 'Alex Morgan', email: 'alex.morgan@demo.focusmate.local', badge: 'High Focus · 88%+' },
        { name: 'Sarah Johnson', email: 'sarah.johnson@demo.focusmate.local', badge: 'Average · 74%' },
        { name: 'Daniel Smith', email: 'daniel.smith@demo.focusmate.local', badge: 'Distracted · 54%' },
        { name: 'Emma Wilson', email: 'emma.wilson@demo.focusmate.local', badge: 'Night Owl · 83%' },
        { name: 'Ryan Cooper', email: 'ryan.cooper@demo.focusmate.local', badge: 'Improving · 52→85%' },
      ]
    : [];

  const handleDemoLogin = async (demoEmail) => {
    setErrorMsg('');
    setFieldErrors({});
    setEmail(demoEmail);
    setPassword('DemoFocus!2026');
    setIsSubmitting(true);
    try {
      await login({ email: demoEmail, password: 'DemoFocus!2026' });
      if (guestCount > 0) {
        setShowImportPrompt(true);
      } else {
        if (onAuthSuccess) onAuthSuccess();
        onClose();
      }
    } catch (err) {
      setErrorMsg(err.message || 'Demo sign-in failed. Run seed_demo_data first.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImportChoice = async (shouldImport) => {
    if (shouldImport) {
      await importGuestData();
    }
    setShowImportPrompt(false);
    if (onAuthSuccess) onAuthSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-cyan-500/30 bg-slate-900/95 p-6 shadow-2xl shadow-cyan-950/50 text-slate-100"
      >
        {showImportPrompt ? (
          <div className="text-center py-4 space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-cyan-500/20 border border-cyan-400 flex items-center justify-center text-cyan-400 text-2xl">
              📥
            </div>
            <h3 className="text-xl font-bold text-cyan-300">
              {language === 'bn' ? 'গেস্ট সেশন ইম্পোর্ট করবেন?' : 'Import Guest Sessions?'}
            </h3>
            <p className="text-sm text-slate-400">
              {language === 'bn'
                ? `আপনার ডিভাইসে ${guestCount}টি লোকাল স্টাডি সেশন সেভ করা আছে। এগুলো আপনার নতুন অ্যাকাউন্টে ক্লাউড সিঙ্ক করতে চান?`
                : `You have ${guestCount} local study session(s) saved on this device. Would you like to sync them to your cloud account?`}
            </p>
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={() => handleImportChoice(false)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-800 text-slate-300 text-sm font-semibold hover:bg-slate-750 transition"
              >
                {language === 'bn' ? 'না, দরকার নেই' : 'Skip'}
              </button>
              <button
                type="button"
                onClick={() => handleImportChoice(true)}
                className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-sm font-semibold shadow-lg shadow-cyan-500/20 hover:brightness-110 transition"
              >
                {language === 'bn' ? 'হ্যাঁ, ইম্পোর্ট করুন' : 'Yes, Import'}
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-xl">⚡</span>
                <h2 className="text-lg font-bold text-white tracking-wide">
                  {mode === 'login'
                    ? language === 'bn' ? 'লগইন করুন' : 'Sign In'
                    : language === 'bn' ? 'অ্যাকাউন্ট তৈরি করুন' : 'Create Account'}
                </h2>
              </div>
              <button
                onClick={onClose}
                className="text-slate-400 hover:text-white transition p-1 text-lg rounded-lg hover:bg-slate-800"
              >
                ✕
              </button>
            </div>

            {/* Mode switch tabs */}
            <div className="flex mt-4 p-1 rounded-xl bg-slate-950/60 border border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg('');
                  setFieldErrors({});
                }}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition ${
                  mode === 'login'
                    ? 'bg-cyan-500 text-slate-950 shadow-md font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {language === 'bn' ? 'লগইন' : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMsg('');
                  setFieldErrors({});
                }}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition ${
                  mode === 'register'
                    ? 'bg-cyan-500 text-slate-950 shadow-md font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {language === 'bn' ? 'রেজিস্টার' : 'Register'}
              </button>
            </div>

            {errorMsg && (
              <div className="mt-3 p-3 rounded-lg border border-red-500/40 bg-red-950/40 text-red-300 text-xs flex items-center gap-2">
                <span>⚠️</span>
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    {language === 'bn' ? 'আপনার নাম' : 'Full Name'}
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder={language === 'bn' ? 'যেমন: রাফিদ' : 'e.g. John Doe'}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition"
                  />
                  {fieldErrors.display_name && (
                    <p className="text-[11px] text-red-400 mt-1">{fieldErrors.display_name[0]}</p>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {language === 'bn' ? 'ইমেইল' : 'Email Address'}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition"
                />
                {fieldErrors.email && (
                  <p className="text-[11px] text-red-400 mt-1">{fieldErrors.email[0]}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {language === 'bn' ? 'পাসওয়ার্ড' : 'Password'}
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition"
                />
                {fieldErrors.password && (
                  <p className="text-[11px] text-red-400 mt-1">{fieldErrors.password[0]}</p>
                )}
                {mode === 'login' && (
                  <div className="flex justify-end pt-1">
                    <a
                      href="/forgot-password"
                      onClick={(e) => {
                        e.preventDefault();
                        onClose();
                        window.location.href = '/forgot-password';
                      }}
                      className="text-[11px] text-cyan-400 hover:underline"
                    >
                      {language === 'bn' ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot Password?'}
                    </a>
                  </div>
                )}
              </div>

              {mode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      {language === 'bn' ? 'পছন্দের ভাষা' : 'Preferred Language'}
                    </label>
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-sm text-slate-200 focus:outline-none focus:border-cyan-400"
                    >
                      <option value="bn">বাংলা (Bengali)</option>
                      <option value="en">English</option>
                    </select>
                  </div>

                  <div className="flex items-start gap-2 pt-1 text-[11px] text-slate-300">
                    <input
                      type="checkbox"
                      id="ageConfirmed"
                      checked={ageConfirmed}
                      onChange={(e) => setAgeConfirmed(e.target.checked)}
                      required
                      className="mt-0.5 rounded border-slate-700 bg-slate-950 text-cyan-500 focus:ring-0"
                    />
                    <label htmlFor="ageConfirmed" className="cursor-pointer leading-tight">
                      {language === 'bn'
                        ? 'আমি নিশ্চিত করছি যে আমার বয়স ১৩+ বছর অথবা অভিভাবকের সম্মতি রয়েছে।'
                        : 'I confirm that I am 13+ years of age or have parental permission.'}
                    </label>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 py-2.5 px-4 rounded-xl font-semibold text-sm bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 hover:brightness-110 active:scale-[0.98] transition shadow-lg shadow-cyan-500/25 disabled:opacity-50"
              >
                {isSubmitting
                  ? language === 'bn' ? 'অপেক্ষা করুন...' : 'Processing...'
                  : mode === 'login'
                  ? language === 'bn' ? 'প্রবেশ করুন' : 'Sign In'
                  : language === 'bn' ? 'অ্যাকাউন্ট খুলুন' : 'Create Account'}
              </button>
            </form>

            {import.meta.env.DEV && mode === 'login' && DEMO_ACCOUNTS.length > 0 && (
              <div className="mt-4 pt-3 border-t border-slate-800/80">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-400/90 mb-2">
                  Demo Accounts (Dev Only)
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

            <div className="mt-4 pt-3 border-t border-slate-800/80 text-center text-xs text-slate-400">
              {language === 'bn' ? (
                <span>
                  কোনো ব্যক্তিগত ডেটা বা ওয়েবক্যাম ভিডিও ক্লাউডে পাঠানো হয় না।{' '}
                  <span className="text-cyan-400 font-medium">১০০% অন-ডিভাইস AI</span>
                </span>
              ) : (
                <span>
                  No video or facial data is ever sent to our servers.{' '}
                  <span className="text-cyan-400 font-medium">100% On-Device AI</span>
                </span>
              )}
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
}
