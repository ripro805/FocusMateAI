/**
 * FocusMate AI - PermissionGate Component
 * Friendly sci-fi error modal & troubleshooting guide for camera issues:
 * Permission Denied, Camera Not Found, Device Occupied/In-Use, or Browser Unsupported.
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export function PermissionGate({ error, onRetry, onDismiss }) {
  if (!error) return null;

  const { code, title, message } = error;

  const getTroubleshootingSteps = () => {
    switch (code) {
      case 'PERMISSION_DENIED':
        return [
          'Click the lock / tune icon in your browser URL address bar.',
          'Find "Camera" and change the permission from "Block" to "Allow".',
          'Reload the page or click "Try Again" below.',
        ];
      case 'NOT_FOUND':
        return [
          'Check that an external webcam is securely plugged into your USB port.',
          'Verify your laptop webcam privacy slider/switch is open.',
          'Open Device Manager to ensure camera drivers are working.',
        ];
      case 'IN_USE':
        return [
          'Close Zoom, Microsoft Teams, Skype, Google Meet, or Discord.',
          'Close any other browser tab or program that might be accessing the webcam.',
          'Click "Try Again" once the camera is freed.',
        ];
      default:
        return [
          'Check that you are opening the site via http://localhost:5173 or HTTPS.',
          'Ensure your browser (Chrome, Edge, Firefox, Brave) is up to date.',
        ];
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/85 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="w-full max-w-md cyber-glass border border-rose-500/40 rounded-2xl p-6 shadow-2xl shadow-rose-950/60 relative overflow-hidden"
        >
          {/* Top glowing ambient bar */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-rose-500 via-amber-400 to-rose-500" />

          {/* Error Icon */}
          <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-4 shadow-[0_0_20px_rgba(244,63,94,0.3)]">
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>

          {/* Title & Description */}
          <h3 className="font-heading text-xl font-bold text-white mb-2 tracking-wide">
            {title || 'Camera Access Alert'}
          </h3>
          <p className="text-sm text-slate-300 mb-4 leading-relaxed">
            {message}
          </p>

          {/* Troubleshooting Checklist */}
          <div className="bg-navy-900/80 rounded-xl p-3.5 border border-slate-700/60 mb-5 text-left">
            <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-400 font-semibold block mb-2">
              Troubleshooting Steps:
            </span>
            <ul className="space-y-1.5 text-xs text-slate-300">
              {getTroubleshootingSteps().map((step, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-cyan-400 font-mono font-bold">{idx + 1}.</span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3">
            {onDismiss && (
              <button
                onClick={onDismiss}
                className="px-4 py-2 rounded-xl text-xs font-mono text-slate-400 hover:text-white transition-colors"
              >
                Dismiss
              </button>
            )}
            <button
              onClick={onRetry}
              className="px-5 py-2.5 rounded-xl font-heading font-semibold text-xs tracking-wider uppercase bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-navy-950 shadow-[0_0_15px_rgba(34,211,238,0.4)] transition-all"
            >
              Try Again
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
