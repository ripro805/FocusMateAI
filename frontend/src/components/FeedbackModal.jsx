import React, { useState } from 'react';
import { submitFeedback } from '../api/auth';
import { useI18n } from '../i18n/I18nContext';

export default function FeedbackModal({ isOpen, onClose }) {
  const { lang } = useI18n();
  const [category, setCategory] = useState('bug');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const isBn = lang === 'bn';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (message.trim().length < 5) {
      setError(isBn ? 'অনুগ্রহ করে অন্তত ৫ অক্ষরের বার্তা লিখুন।' : 'Please enter at least 5 characters.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      await submitFeedback({
        category,
        message: message.trim(),
        app_version: '1.0.0',
      });
      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        setMessage('');
        onClose();
      }, 1500);
    } catch (err) {
      setError(err.message || 'Failed to submit feedback.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">💬</span>
            <h2 className="font-bold text-white text-base">
              {isBn ? 'মতামত বা বাগ রিপোর্ট' : 'Feedback or Bug Report'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white font-mono text-lg"
          >
            ✕
          </button>
        </div>

        {isSuccess ? (
          <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs text-center">
            {isBn ? 'ধন্যবাদ! আপনার বার্তা সফলভাবে জমা হয়েছে।' : 'Thank you! Your feedback has been received.'}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {error && (
              <div className="p-2.5 rounded-lg bg-rose-950/40 border border-rose-500/30 text-rose-300">
                {error}
              </div>
            )}

            <div>
              <label className="block text-slate-400 mb-1">
                {isBn ? 'ক্যাটাগরি' : 'Category'}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-cyan-400"
              >
                <option value="bug">{isBn ? 'বাগ রিপোর্ট (Bug Report)' : 'Bug Report'}</option>
                <option value="feature">{isBn ? 'নতুন ফিচারের অনুরোধ (Feature Request)' : 'Feature Request'}</option>
                <option value="praise">{isBn ? 'প্রশংসা বা ভালোলাগা (Praise)' : 'Praise'}</option>
                <option value="other">{isBn ? 'অন্যান্য (Other)' : 'Other'}</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">
                {isBn ? 'আপনার বার্তা' : 'Message'}
              </label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={isBn ? 'অ্যাপটি উন্নত করতে আপনার মতামত লিখুন...' : 'Describe what happened or how we can improve FocusMate AI...'}
                required
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-cyan-400 resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono transition"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold transition disabled:opacity-50"
              >
                {isSubmitting ? (isBn ? 'জমা হচ্ছে...' : 'Submitting...') : (isBn ? 'জমা দিন' : 'Submit')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
