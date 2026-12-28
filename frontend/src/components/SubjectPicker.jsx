import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../i18n/I18nContext.jsx';
import * as subjectsApi from '../api/subjects.js';

const DEFAULT_SUBJECTS = [
  { id: 'math', name: 'Math (গণিত)', color: '#F59E0B' },
  { id: 'physics', name: 'Physics (পদার্থবিজ্ঞান)', color: '#3B82F6' },
  { id: 'chemistry', name: 'Chemistry (রসায়ন)', color: '#10B981' },
  { id: 'biology', name: 'Biology (জীববিজ্ঞান)', color: '#EC4899' },
  { id: 'english', name: 'English (ইংরেজি)', color: '#8B5CF6' },
  { id: 'programming', name: 'Programming (কোডিং)', color: '#06B6D4' },
];

export default function SubjectPicker({ activeSubject, onSelectSubject, disabled = false }) {
  const { isAuthenticated } = useAuth();
  const { locale } = useI18n();
  const isBn = locale === 'bn';
  const [subjects, setSubjects] = useState(DEFAULT_SUBJECTS);
  const [isOpen, setIsOpen] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectColor, setNewSubjectColor] = useState('#3B82F6');
  const [isCreating, setIsCreating] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
  const containerRef = useRef(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  const updateMenuPosition = useCallback(() => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const menuWidth = 256;
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - menuWidth - 8);
    setMenuPos({
      top: rect.bottom + 8,
      left,
    });
  }, []);

  // Close dropdown on outside click or Escape, and keep portal position synced
  useEffect(() => {
    if (!isOpen) return;
    updateMenuPosition();

    const handlePointerDown = (e) => {
      const inTrigger = containerRef.current && containerRef.current.contains(e.target);
      const inMenu = menuRef.current && menuRef.current.contains(e.target);
      if (!inTrigger && !inMenu) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', updateMenuPosition, true);
    window.addEventListener('resize', updateMenuPosition);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', updateMenuPosition, true);
      window.removeEventListener('resize', updateMenuPosition);
    };
  }, [isOpen, updateMenuPosition]);

  // Fetch subjects if user is logged in
  useEffect(() => {
    if (!isAuthenticated) {
      setSubjects(DEFAULT_SUBJECTS);
      return;
    }

    async function loadSubjects() {
      try {
        const data = await subjectsApi.listSubjects();
        if (data && data.length > 0) {
          setSubjects(data);
        } else {
          setSubjects(DEFAULT_SUBJECTS);
        }
      } catch (e) {
        setSubjects(DEFAULT_SUBJECTS);
      }
    }
    loadSubjects();
  }, [isAuthenticated]);

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;

    if (!isAuthenticated) {
      // In guest mode, add locally to list
      const localSub = {
        id: `guest_${Date.now()}`,
        name: newSubjectName.trim(),
        color: newSubjectColor,
      };
      setSubjects((prev) => [...prev, localSub]);
      onSelectSubject(localSub);
      setNewSubjectName('');
      setIsCreating(false);
      return;
    }

    try {
      const created = await subjectsApi.createSubject({
        name: newSubjectName.trim(),
        color: newSubjectColor,
      });
      setSubjects((prev) => [...prev, created]);
      onSelectSubject(created);
      setNewSubjectName('');
      setIsCreating(false);
    } catch (err) {
      alert(err.message || 'Error creating subject');
    }
  };

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-700/80 text-xs font-medium text-slate-200 hover:border-cyan-500/50 hover:bg-slate-850 transition shadow-sm disabled:opacity-50"
      >
        <span
          className="w-2.5 h-2.5 rounded-full"
          style={{ backgroundColor: activeSubject?.color || '#94A3B8' }}
        />
        <span className="truncate max-w-[140px]">
          {activeSubject ? activeSubject.name : (isBn ? 'বিষয় নির্বাচন করুন' : 'Select Subject')}
        </span>
        <span className="text-[10px] text-slate-400">▼</span>
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={menuRef}
            style={{ top: menuPos.top, left: menuPos.left }}
            className="fixed z-[9999] w-64 rounded-2xl bg-slate-900/95 border border-slate-700/80 shadow-2xl shadow-cyan-950/60 p-2 backdrop-blur-md"
          >
          <div className="px-2 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex justify-between items-center">
            <span>{isBn ? 'স্টাডি বিষয়' : 'Study Subjects'}</span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-white text-xs"
            >
              ✕
            </button>
          </div>

          <div className="max-h-56 overflow-y-auto space-y-1 my-1">
            <button
              type="button"
              onClick={() => {
                onSelectSubject(null);
                setIsOpen(false);
              }}
              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-2 transition ${
                !activeSubject
                  ? 'bg-cyan-500/20 text-cyan-300 font-semibold border border-cyan-500/40'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-slate-500" />
              <span>{isBn ? 'সাধারণ (কোনো বিষয় নেই)' : 'General (No Subject)'}</span>
            </button>

            {subjects.map((sub) => {
              const isSelected = activeSubject && (activeSubject.id === sub.id || activeSubject.name === sub.name);
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    onSelectSubject(sub);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between gap-2 transition ${
                    isSelected
                      ? 'bg-cyan-500/20 text-cyan-300 font-semibold border border-cyan-500/40'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <span
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: sub.color }}
                    />
                    <span className="truncate">{sub.name}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Add custom subject */}
          <div className="pt-2 border-t border-slate-800">
            {!isCreating ? (
              <button
                type="button"
                onClick={() => setIsCreating(true)}
                className="w-full text-left px-2 py-1 text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-medium transition"
              >
                <span>+</span> <span>{isBn ? 'নতুন বিষয় যুক্ত করুন' : 'Add New Subject'}</span>
              </button>
            ) : (
              <form onSubmit={handleCreateSubject} className="space-y-2 p-1">
                <input
                  type="text"
                  required
                  placeholder={isBn ? 'বিষয়ের নাম...' : 'Subject name...'}
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  className="w-full px-2 py-1 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-cyan-400"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={newSubjectColor}
                    onChange={(e) => setNewSubjectColor(e.target.value)}
                    className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
                  />
                  <button
                    type="submit"
                    className="flex-1 py-1 px-2 rounded-lg bg-cyan-500 text-slate-950 text-xs font-semibold hover:bg-cyan-400"
                  >
                    {isBn ? 'যুক্ত করুন' : 'Add'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCreating(false)}
                    className="text-xs text-slate-400 hover:text-white px-1"
                  >
                    {isBn ? 'বাতিল' : 'Cancel'}
                  </button>
                </div>
              </form>
            )}
          </div>
          </div>,
          document.body
        )}
    </div>
  );
}
