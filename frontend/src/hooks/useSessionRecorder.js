import { useRef, useState, useEffect, useCallback } from 'react';
import { SessionRecorder } from '../lib/sessionRecorder.js';
import { idbGet, idbSet, idbDelete, STORES } from '../lib/idb.js';

const DRAFT_KEY = 'active_session';
const DRAFT_AUTOSAVE_INTERVAL_MS = 30000; // 30 seconds

export function useSessionRecorder() {
  const recorderRef = useRef(new SessionRecorder());
  const [isRecording, setIsRecording] = useState(false);
  const [activeSubject, setActiveSubject] = useState(null);
  const [recoverableDraft, setRecoverableDraft] = useState(null);
  const autosaveTimerRef = useRef(null);

  // Check for crash recovery draft on initial load
  useEffect(() => {
    async function checkDraft() {
      try {
        const draft = await idbGet(STORES.DRAFTS, DRAFT_KEY);
        if (draft && draft.stateSeconds) {
          const totalSec = Object.values(draft.stateSeconds).reduce((a, b) => a + b, 0);
          if (totalSec >= 30) {
            setRecoverableDraft(draft);
          } else {
            await idbDelete(STORES.DRAFTS, DRAFT_KEY);
          }
        }
      } catch (e) {
        console.warn('[SessionRecorder] Error checking draft:', e);
      }
    }
    checkDraft();
  }, []);

  // Periodic autosave to IndexedDB
  const saveDraft = useCallback(async () => {
    if (!recorderRef.current.isRecording) return;
    try {
      const serialized = recorderRef.current.serialize();
      await idbSet(STORES.DRAFTS, {
        key: DRAFT_KEY,
        savedAt: Date.now(),
        subject: activeSubject,
        ...serialized,
      });
    } catch (e) {
      console.warn('[SessionRecorder] Autosave draft failed:', e);
    }
  }, [activeSubject]);

  const start = useCallback((subject = null) => {
    setActiveSubject(subject);
    recorderRef.current.start(Date.now());
    setIsRecording(true);

    if (autosaveTimerRef.current) clearInterval(autosaveTimerRef.current);
    autosaveTimerRef.current = setInterval(saveDraft, DRAFT_AUTOSAVE_INTERVAL_MS);
  }, [saveDraft]);

  const tick = useCallback((state, metrics, phone = null) => {
    if (recorderRef.current.isRecording) {
      recorderRef.current.tick(Date.now(), state, metrics, phone);
    }
  }, []);

  const recordEvent = useCallback((type, payload = null) => {
    if (recorderRef.current.isRecording) {
      recorderRef.current.recordEvent(type, payload, Date.now());
    }
  }, []);

  const recordBlink = useCallback(() => {
    if (recorderRef.current.isRecording) {
      recorderRef.current.recordBlink();
    }
  }, []);

  const stop = useCallback(async () => {
    if (autosaveTimerRef.current) {
      clearInterval(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }

    const data = recorderRef.current.stop(Date.now());
    const isEligible = recorderRef.current.isEligibleForSave();
    setIsRecording(false);

    // Clear active draft from IDB
    try {
      await idbDelete(STORES.DRAFTS, DRAFT_KEY);
    } catch (e) {
      console.warn('[SessionRecorder] Clear draft error:', e);
    }

    return {
      isEligible,
      data,
      subject: activeSubject,
    };
  }, [activeSubject]);

  const discardDraft = useCallback(async () => {
    try {
      await idbDelete(STORES.DRAFTS, DRAFT_KEY);
    } finally {
      setRecoverableDraft(null);
    }
  }, []);

  const recoverDraft = useCallback(async () => {
    if (!recoverableDraft) return null;
    try {
      recorderRef.current.deserialize(recoverableDraft);
      const data = recorderRef.current.getData();
      const subject = recoverableDraft.subject || null;
      await idbDelete(STORES.DRAFTS, DRAFT_KEY);
      setRecoverableDraft(null);
      return {
        data,
        subject,
      };
    } catch (err) {
      console.error('[SessionRecorder] Error restoring draft:', err);
      return null;
    }
  }, [recoverableDraft]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (autosaveTimerRef.current) {
        clearInterval(autosaveTimerRef.current);
      }
    };
  }, []);

  const setWebSummary = useCallback((summary) => {
    recorderRef.current.setWebSummary(summary);
  }, []);

  return {
    isRecording,
    start,
    tick,
    recordEvent,
    recordBlink,
    setWebSummary,
    stop,
    activeSubject,
    setActiveSubject,
    recoverableDraft,
    recoverDraft,
    discardDraft,
    getRecorderData: () => recorderRef.current.getData(),
  };
}
