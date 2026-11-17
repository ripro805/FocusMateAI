import React, { useState } from 'react';
import { resendVerification } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';

export default function EmailVerificationBanner() {
  const { user, isAuthenticated } = useAuth();
  const { lang } = useI18n();
  const [isSending, setIsSending] = useState(false);
  const [sentMessage, setSentMessage] = useState(false);

  // If user is guest or already verified, do not display
  if (!isAuthenticated || !user || user.email_verified_at) {
    return null;
  }

  const isBn = lang === 'bn';

  const handleResend = async () => {
    setIsSending(true);
    try {
      await resendVerification();
      setSentMessage(true);
    } catch {
      // Handled
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="bg-amber-950/80 border-b border-amber-500/40 px-4 py-2.5 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-3 relative z-30">
      <div className="flex items-center gap-2">
        <span className="text-amber-400 text-base">⚠️</span>
        <span>
          {isBn
            ? 'আপনার ইমেইল ভেরিফাই করা হয়নি। স্টাডি রুম এবং এআই কোচ অ্যাক্সেস করতে ইমেইল ভেরিফাই করুন।'
            : 'Your email address is not verified yet. Verify your email to access AI Coach and social features.'}
        </span>
      </div>

      <div className="flex items-center gap-3">
        {sentMessage ? (
          <span className="text-emerald-400 font-mono">
            {isBn ? '✓ ইমেইল পাঠানো হয়েছে' : '✓ Link sent to your inbox'}
          </span>
        ) : (
          <button
            onClick={handleResend}
            disabled={isSending}
            className="px-3 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-100 font-mono text-[11px] transition disabled:opacity-50"
          >
            {isSending ? (isBn ? 'পাঠানো হচ্ছে...' : 'Sending...') : (isBn ? 'ভেরিফিকেশন লিঙ্ক পুনরায় পাঠান' : 'Resend Verification Link')}
          </button>
        )}
      </div>
    </div>
  );
}
