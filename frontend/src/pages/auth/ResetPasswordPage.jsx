import React, { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { confirmPasswordReset } from '../../api/auth';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const uid = searchParams.get('uid');
  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      await confirmPasswordReset({
        uid,
        token,
        newPassword: password,
      });
      setIsSuccess(true);
    } catch (err) {
      setError(err.message || 'Password reset link is invalid or expired.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!uid || !token) {
    return (
      <div className="min-h-screen bg-[#05060f] text-slate-100 flex items-center justify-center p-6">
        <div className="w-full max-w-md p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-4">
          <h1 className="text-xl font-bold text-rose-400">Invalid Reset Link</h1>
          <p className="text-xs text-slate-300">
            This password reset link is missing required authentication parameters.
          </p>
          <Link to="/forgot-password" className="inline-block text-xs text-cyan-400 underline">
            Request a new password reset link
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#05060f] text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-md p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-6">
        <div className="w-14 h-14 mx-auto rounded-full bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-2xl">
          🔒
        </div>

        <div>
          <h1 className="text-xl font-bold text-white mb-1">Set New Password</h1>
          <p className="text-xs text-slate-400">
            Choose a strong password with at least 8 characters.
          </p>
        </div>

        {isSuccess ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs">
              Your password has been changed successfully. All previous device sessions have been revoked for your security.
            </div>
            <Link
              to="/app"
              className="inline-block w-full py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-sm transition"
            >
              Sign In with New Password →
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-left">
            {error && (
              <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-500/30 text-rose-300 text-xs">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs text-slate-400 mb-1 font-mono">New Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={8}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-cyan-400 outline-none text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1 font-mono">Confirm New Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={8}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:border-cyan-400 outline-none text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-sm transition disabled:opacity-50"
            >
              {isSubmitting ? 'Updating Password...' : 'Save New Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
