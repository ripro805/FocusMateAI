import React, { useState } from 'react';
import { SOUND_LIBRARY, SOUND_PRESETS } from '../../lib/audio/ambientEngine';
import { useAmbientAudio } from '../../context/AmbientAudioContext';

export default function AmbientSoundsPanel() {
  const {
    isPlaying,
    isMuted,
    masterVolume,
    activeMix,
    breakBehavior,
    autoStartWithFocus,
    favorites,
    isPanelOpen,
    setIsPanelOpen,
    togglePlay,
    stop,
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
  } = useAmbientAudio();

  const [favName, setFavName] = useState('');

  if (!isPanelOpen) return null;

  const activeCount = Object.keys(activeMix).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div
        role="dialog"
        aria-label="Ambient Sounds Engine"
        className="w-full max-w-2xl rounded-2xl border border-cyan-500/30 bg-slate-950 p-6 text-slate-100 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <span>🎧</span>
              <span>Ambient Sounds Engine</span>
              {isPlaying && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  ● PLAYING ({activeCount} track{activeCount === 1 ? '' : 's'})
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              100% on-device procedural Web Audio soundscapes • Zero network & zero microphone usage
            </p>
          </div>
          <button
            onClick={() => setIsPanelOpen(false)}
            className="text-slate-400 hover:text-white px-2 py-1 text-sm"
            aria-label="Close Ambient Sounds"
          >
            ✕
          </button>
        </div>

        {/* Transport & Master Volume */}
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={togglePlay}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-bold text-xs shadow-lg shadow-cyan-500/20"
            >
              {isPlaying ? '⏸ Pause' : '▶ Play Mix'}
            </button>
            <button
              onClick={stop}
              disabled={!isPlaying && activeCount === 0}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 disabled:opacity-50"
            >
              ⏹ Stop
            </button>
            <button
              onClick={toggleMute}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border ${
                isMuted
                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                  : 'bg-slate-800 text-slate-200 border-slate-700'
              }`}
            >
              {isMuted ? '🔇 Muted' : '🔊 Sound On'}
            </button>
          </div>

          <div className="flex items-center gap-3 flex-1 sm:max-w-[220px]">
            <span className="text-xs text-slate-400">Master</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(masterVolume * 100)}
              onChange={(e) => setMasterVolume(Number(e.target.value) / 100)}
              aria-label="Master Volume"
              className="w-full accent-cyan-400"
            />
            <span className="text-xs font-mono text-cyan-300 w-9 text-right">
              {Math.round(masterVolume * 100)}%
            </span>
          </div>
        </div>

        {/* Presets */}
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Presets</div>
          <div className="flex flex-wrap gap-2">
            {SOUND_PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => applyPreset(preset.id)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-xs text-slate-200 transition"
              >
                ✨ {preset.name}
              </button>
            ))}
          </div>
        </div>

        {/* 11 Sound Categories Mixer */}
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Sound Library & Multi-Track Mixer ({SOUND_LIBRARY.length} Sounds)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {SOUND_LIBRARY.map((snd) => {
              const vol = activeMix[snd.id] || 0;
              const active = vol > 0;
              return (
                <div
                  key={snd.id}
                  className={`p-3 rounded-xl border transition space-y-2 ${
                    active
                      ? 'border-cyan-500/40 bg-cyan-950/20'
                      : 'border-slate-800 bg-slate-900/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <button
                      onClick={() => toggleSound(snd.id)}
                      className="flex items-center gap-2 text-left text-xs font-semibold text-white"
                    >
                      <span className="text-base">{snd.icon}</span>
                      <span>{snd.name}</span>
                      <span className="text-[10px] text-slate-400">({snd.nameBn})</span>
                    </button>
                    <span className="text-[11px] font-mono text-cyan-300">
                      {Math.round(vol * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(vol * 100)}
                    onChange={(e) => setSoundVolume(snd.id, Number(e.target.value) / 100)}
                    aria-label={`${snd.name} volume`}
                    className="w-full accent-cyan-400 h-1.5"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Save Favorite Combination */}
        <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Favorite Combinations
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!favName.trim()) return;
              saveFavorite(favName);
              setFavName('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              maxLength={40}
              value={favName}
              onChange={(e) => setFavName(e.target.value)}
              placeholder="Name current sound mix..."
              className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
            />
            <button
              type="submit"
              disabled={activeCount === 0}
              className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white disabled:opacity-50"
            >
              ★ Save Mix
            </button>
          </form>

          {favorites.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {favorites.map((fav) => (
                <div
                  key={fav.id}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-800 border border-slate-700 text-xs"
                >
                  <button
                    onClick={() => applyMix(fav.mix, true)}
                    className="text-amber-300 hover:text-amber-200 font-medium"
                  >
                    ★ {fav.name}
                  </button>
                  <button
                    onClick={() => deleteFavorite(fav.id)}
                    className="text-slate-500 hover:text-rose-400 ml-1"
                    aria-label={`Remove ${fav.name}`}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Focus Mode Integration Settings */}
        <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2.5 text-xs">
          <div className="font-semibold uppercase tracking-wider text-slate-400">
            Focus Mode & Break Behavior
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-slate-300">
              <span>During Pomodoro breaks:</span>
              <select
                value={breakBehavior}
                onChange={(e) => setBreakBehavior(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-white"
              >
                <option value="duck">Lower volume (25%)</option>
                <option value="pause">Pause playback</option>
                <option value="keep">Keep playing</option>
              </select>
            </label>

            <label className="flex items-center gap-2 text-slate-300">
              <input
                type="checkbox"
                checked={autoStartWithFocus}
                onChange={(e) => setAutoStartWithFocus(e.target.checked)}
                className="rounded border-slate-600 text-cyan-500"
              />
              <span>Start sound mix when I start a Focus Session</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
