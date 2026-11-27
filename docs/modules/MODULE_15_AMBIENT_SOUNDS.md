# Module 15 — Ambient Sounds Engine

**Branch:** `module-15-ambient-sounds`  
**Base:** `module-14-smart-scheduling-calendar`  

---

## 1. Overview
Module 15 integrates a 100% on-device **Procedural Ambient Sounds Engine** using the Web Audio API, preserving existing `chime.js` Pomodoro chimes and `alertManager.js` attention alerts.

## 2. Sound Library & Procedural Audio (`frontend/src/lib/audio/ambientEngine.js`)
- Synthesizes all **11 required ambient categories** on-device using precomputed 3-second seamless looped `AudioBuffer`s, BiquadFilters, and subtle LFO modulation for low CPU overhead:
  1. Rain (`rain`)
  2. Heavy Rain (`heavy_rain`)
  3. Forest (`forest`)
  4. Ocean Waves (`ocean_waves`)
  5. Fireplace (`fireplace`)
  6. Cafe Ambience (`cafe_ambience`)
  7. White Noise (`white_noise`)
  8. Pink Noise (`pink_noise`)
  9. Brown Noise (`brown_noise`)
  10. Wind (`wind`)
  11. Night Ambience (`night_ambience`)
- Includes 4 built-in presets (`Rainy Study Room`, `Deep Brown Focus`, `Ocean & Wind`, `Rainy Cafe`).

## 3. Mixer, Persistence & Focus Integration
- **`AmbientAudioContext.jsx`:** Mounted above `<Routes>` in `App.jsx` so playback stays uninterrupted across page navigation.
- **Controls:** Play/Pause/Stop, Master Volume, individual track volume sliders, multi-track mixing, Mute/Unmute, smooth gain fade-in/fade-out, favorite combinations saved in `localStorage`, and automatic restoration of previous mix settings (never auto-playing without user interaction).
- **Focus & Break Behavior:** Configurable break handling (`duck` to 25%, `pause`, or `keep`) and optional start-with-focus toggle.
- **Privacy & Cleanup:** Zero microphone access, zero network requests, and clean `AudioBufferSourceNode` disconnection on `stop()`/`destroy()`.
