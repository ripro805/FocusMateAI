/**
 * FocusMate AI - Coach Page
 */

import React from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import CoachHome from '../components/coach/CoachHome.jsx';

export default function CoachPage() {
  const { user, isAuthenticated, guestMode } = useAuth();

  const isParent = user?.profile?.role === 'parent';

  const handleApplyPomodoro = (durationMinutes) => {
    try {
      localStorage.setItem('focusmate_pomodoro_work_duration', String(durationMinutes));
      console.log(`[Coach] Applied adaptive Pomodoro duration: ${durationMinutes}m`);
    } catch (e) {
      console.warn('Could not save pomodoro setting:', e);
    }
  };

  return (
    <div className="min-h-screen bg-[#05060f] text-slate-100 p-4 sm:p-6 lg:p-8">
      <CoachHome
        isAuthenticated={isAuthenticated && !guestMode}
        isParent={isParent}
        onApplyPomodoro={handleApplyPomodoro}
      />
    </div>
  );
}
