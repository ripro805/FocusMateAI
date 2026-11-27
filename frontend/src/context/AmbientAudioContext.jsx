import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { AmbientSoundsEngine, SOUND_PRESETS } from '../lib/audio/ambientEngine';

const CONFIG_KEY = 'focusmate_ambient_config_v1';
const FAVORITES_KEY = 'focusmate_ambient_favorites_v1';

const AmbientAudioContext = createContext(null);

function loadConfig() {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return {
    masterVolume: 0.7,
    isMuted: false,
    activeMix: { rain: 0.6 },
    breakBehavior: 'duck', // 'duck' | 'pause' | 'keep'
    autoStartWithFocus: false,
  };
}

function loadFavorites() {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return [];
}

export function AmbientAudioProvider({ children }) {
  const engineRef = useRef(null);
  if (!engineRef.current) {
    engineRef.current = new AmbientSoundsEngine();
  }

  const initial = loadConfig();
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(Boolean(initial.isMuted));
  const [masterVolume, setMasterVolumeState] = useState(initial.masterVolume ?? 0.7);
  const [activeMix, setActiveMix] = useState(initial.activeMix || { rain: 0.6 });
  const [breakBehavior, setBreakBehavior] = useState(initial.breakBehavior || 'duck');
  const [autoStartWithFocus, setAutoStartWithFocus] = useState(Boolean(initial.autoStartWithFocus));
  const [favorites, setFavorites] = useState(loadFavorites);
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  // Sync engine defaults without auto-playing
  useEffect(() => {
    const eng = engineRef.current;
    eng.setMasterVolume(masterVolume);
    eng.setMuted(isMuted);
    eng.activeMix = { ...activeMix };
  }, []);

  // Persist config
  useEffect(() => {
    try {
      localStorage.setItem(
        CONFIG_KEY,
        JSON.stringify({
          masterVolume,
          isMuted,
          activeMix,
          breakBehavior,
          autoStartWithFocus,
        })
      );
    } catch {
      // ignore
    }
  }, [masterVolume, isMuted, activeMix, breakBehavior, autoStartWithFocus]);

  // Persist favorites
  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // ignore
    }
  }, [favorites]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      engineRef.current?.destroy();
    };
  }, []);

  const play = useCallback(() => {
    const mixToPlay = Object.keys(activeMix).length > 0 ? activeMix : { rain: 0.6 };
    setActiveMix(mixToPlay);
    engineRef.current.play(mixToPlay);
    setIsPlaying(true);
  }, [activeMix]);

  const pause = useCallback(() => {
    engineRef.current.pause();
    setIsPlaying(false);
  }, []);

  const stop = useCallback(() => {
    engineRef.current.stop();
    setIsPlaying(false);
  }, []);

  const togglePlay = useCallback(() => {
    if (isPlaying) pause();
    else play();
  }, [isPlaying, play, pause]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      engineRef.current.setMuted(next);
      return next;
    });
  }, []);

  const setMasterVolume = useCallback((vol) => {
    const clamped = Math.max(0, Math.min(1, Number(vol) || 0));
    setMasterVolumeState(clamped);
    engineRef.current.setMasterVolume(clamped);
  }, []);

  const setSoundVolume = useCallback((soundId, vol) => {
    const clamped = Math.max(0, Math.min(1, Number(vol) || 0));
    setActiveMix((prev) => {
      const next = { ...prev };
      if (clamped <= 0) delete next[soundId];
      else next[soundId] = clamped;
      return next;
    });
    engineRef.current.setSoundVolume(soundId, clamped);
  }, []);

  const toggleSound = useCallback(
    (soundId) => {
      const isActive = Boolean(activeMix[soundId]);
      setSoundVolume(soundId, isActive ? 0 : 0.6);
    },
    [activeMix, setSoundVolume]
  );

  const applyMix = useCallback((mix, shouldPlay = true) => {
    const next = { ...mix };
    setActiveMix(next);
    engineRef.current.applyMix(next);
    if (shouldPlay) {
      engineRef.current.play(next);
      setIsPlaying(true);
    }
  }, []);

  const applyPreset = useCallback(
    (presetId) => {
      const preset = SOUND_PRESETS.find((p) => p.id === presetId);
      if (preset) applyMix(preset.mix, true);
    },
    [applyMix]
  );

  const saveFavorite = useCallback(
    (name) => {
      const trimmed = (name || '').trim();
      if (!trimmed || Object.keys(activeMix).length === 0) return;
      const fav = {
        id: `fav_${Date.now()}`,
        name: trimmed.slice(0, 40),
        mix: { ...activeMix },
      };
      setFavorites((prev) => [fav, ...prev].slice(0, 12));
    },
    [activeMix]
  );

  const deleteFavorite = useCallback((favId) => {
    setFavorites((prev) => prev.filter((f) => f.id !== favId));
  }, []);

  // Focus Mode & Break integration
  const syncFocusSessionState = useCallback(
    ({ isSessionActive, isBreak }) => {
      const eng = engineRef.current;
      if (!isSessionActive) {
        eng.setDuckFactor(1.0);
        return;
      }
      if (isBreak) {
        if (breakBehavior === 'duck') {
          eng.setDuckFactor(0.25);
        } else if (breakBehavior === 'pause' && isPlaying) {
          pause();
        }
      } else {
        eng.setDuckFactor(1.0);
        if (autoStartWithFocus && !isPlaying) {
          play();
        }
      }
    },
    [breakBehavior, autoStartWithFocus, isPlaying, play, pause]
  );

  return (
    <AmbientAudioContext.Provider
      value={{
        isPlaying,
        isMuted,
        masterVolume,
        activeMix,
        breakBehavior,
        autoStartWithFocus,
        favorites,
        isPanelOpen,
        setIsPanelOpen,
        play,
        pause,
        stop,
        togglePlay,
        toggleMute,
        setMasterVolume,
        setSoundVolume,
        toggleSound,
        applyMix,
        applyPreset,
        saveFavorite,
        deleteFavorite,
        setBreakBehavior,
        setAutoStartWithFocus,
        syncFocusSessionState,
      }}
    >
      {children}
    </AmbientAudioContext.Provider>
  );
}

export function useAmbientAudio() {
  const ctx = useContext(AmbientAudioContext);
  if (!ctx) {
    throw new Error('useAmbientAudio must be used within AmbientAudioProvider');
  }
  return ctx;
}
