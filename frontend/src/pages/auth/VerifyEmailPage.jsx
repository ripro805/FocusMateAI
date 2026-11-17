import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { verifyEmail, resendVerification } from '../../api/auth';
import { useAuth } from '../../context/AuthContext';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshMe } = useAuth();

  const uid = searchParams.get('uid');
  const token = searchParams.get('token');

  const [status, setStatus] = useState('verifying'); // 'verifying', 'success', 'error'
  const [errorMessage, setErrorMessage] = useState('');
  const [isResending, setIsResending] = useState(false);
  const [resendSent, setResendSent] = useState(false);

  useEffect(() => {
    if (!uid || !token) {
      setStatus('error');
      setErrorMessage('Missing verification parameters in URL.');
      return;
    }

    async function performVerification() {
      try {
        await verifyEmail({ uid, token });
        await refreshMe?.();
        setStatus('success');
      } catch (err) {
        setStatus('error');
        setErrorMessage(err.message || 'Verification link is invalid or expired.');
      }
    }

    performVerification();
  }, [uid, token, refreshMe]);

  const handleResend = async () => {
    setIsResending(true);
    try {
      await resendVerification();
      setResendSent(true);
    } catch {
      // Handled
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#05060f] text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-md p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-6">
        <div className="w-16 h-16 mx-auto rounded-full bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-3xl">
          {status === 'verifying' && '⏳'}
          {status === 'success' && '🎉'}
          {status === 'error' && '⚠️'}
        </div>

        {status === 'verifying' && (
          <div>
            <h1 className="text-xl font-bold text-white mb-2">Verifying Your Email...</h1>
            <p className="text-xs text-slate-400">Please wait while we confirm your account security.</p>
          </div>
        )}

        {status === 'success' && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold text-emerald-400">Email Verified Successfully!</h1>
            <p className="text-xs text-slate-300">
              Your account is fully verified. You now have access to study rooms, the AI coach, and cloud synchronization.
            </p>
            <Link
              to="/app"
              className="inline-block w-full py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-sm transition"
            >
              Enter Study Cockpit →
            </Link>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold text-rose-400">Verification Link Expired</h1>
            <p className="text-xs text-slate-300">{errorMessage}</p>

            {resendSent ? (
              <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs">
                A fresh verification link has been sent to your email.
              </div>
            ) : (
              <button
                onClick={handleResend}
                disabled={isResending}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-mono transition"
              >
                {isResending ? 'Sending...' : 'Resend Verification Email'}
              </button>
            )}

            <div className="pt-2">
              <Link to="/app" className="text-xs text-slate-400 hover:text-white underline">
                Return to App
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
