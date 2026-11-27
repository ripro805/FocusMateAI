/**
 * FocusMate AI - Module 15 Procedural Ambient Sounds Engine
 * 100% on-device Web Audio API synthesis & multi-track mixer.
 * Zero network requests, zero microphone access, zero copyrighted assets.
 */

export const SOUND_LIBRARY = [
  { id: 'rain', name: 'Rain', nameBn: 'বৃষ্টি', icon: '🌧️', category: 'nature', noiseType: 'pink', filterFreq: 1300, filterType: 'bandpass', q: 0.7, lfoFreq: 0.25, lfoDepth: 250 },
  { id: 'heavy_rain', name: 'Heavy Rain', nameBn: 'ভারী বৃষ্টি', icon: '⛈️', category: 'nature', noiseType: 'pink', filterFreq: 750, filterType: 'lowpass', q: 0.6, lfoFreq: 0.35, lfoDepth: 180 },
  { id: 'forest', name: 'Forest', nameBn: 'অরণ্য', icon: '🌲', category: 'nature', noiseType: 'pink', filterFreq: 900, filterType: 'bandpass', q: 1.2, lfoFreq: 0.14, lfoDepth: 320 },
  { id: 'ocean_waves', name: 'Ocean Waves', nameBn: 'সমুদ্রের ঢেউ', icon: '🌊', category: 'nature', noiseType: 'brown', filterFreq: 520, filterType: 'lowpass', q: 0.8, lfoFreq: 0.11, lfoDepth: 300 },
  { id: 'fireplace', name: 'Fireplace', nameBn: 'আগুনের উষ্ণতা', icon: '🔥', category: 'cozy', noiseType: 'crackle', filterFreq: 600, filterType: 'lowpass', q: 0.7, lfoFreq: 0, lfoDepth: 0 },
  { id: 'cafe_ambience', name: 'Cafe Ambience', nameBn: 'ক্যাফে পরিবেশ', icon: '☕', category: 'cozy', noiseType: 'pink', filterFreq: 580, filterType: 'bandpass', q: 1.4, lfoFreq: 0.22, lfoDepth: 120 },
  { id: 'white_noise', name: 'White Noise', nameBn: 'হোয়াইট নয়েজ', icon: '📻', category: 'noise', noiseType: 'white', filterFreq: 8000, filterType: 'lowpass', q: 0.5, lfoFreq: 0, lfoDepth: 0 },
  { id: 'pink_noise', name: 'Pink Noise', nameBn: 'পিংক নয়েজ', icon: '🎧', category: 'noise', noiseType: 'pink', filterFreq: 4000, filterType: 'lowpass', q: 0.5, lfoFreq: 0, lfoDepth: 0 },
  { id: 'brown_noise', name: 'Brown Noise', nameBn: 'ব্রাউন নয়েজ', icon: '🤎', category: 'noise', noiseType: 'brown', filterFreq: 650, filterType: 'lowpass', q: 0.5, lfoFreq: 0, lfoDepth: 0 },
  { id: 'wind', name: 'Wind', nameBn: 'বাতাস', icon: '🍃', category: 'nature', noiseType: 'pink', filterFreq: 480, filterType: 'bandpass', q: 2.2, lfoFreq: 0.17, lfoDepth: 280 },
  { id: 'night_ambience', name: 'Night Ambience', nameBn: 'রাতের নিস্তব্ধতা', icon: '🌙', category: 'nature', noiseType: 'brown', filterFreq: 400, filterType: 'lowpass', q: 0.9, lfoFreq: 0.09, lfoDepth: 90 },
];

export const SOUND_PRESETS = [
  {
    id: 'rainy_study',
    name: 'Rainy Study Room',
    mix: { rain: 0.65, fireplace: 0.35 },
  },
  {
    id: 'deep_brown',
    name: 'Deep Brown Focus',
    mix: { brown_noise: 0.75, night_ambience: 0.25 },
  },
  {
    id: 'coastal_breeze',
    name: 'Ocean & Wind',
    mix: { ocean_waves: 0.7, wind: 0.3 },
  },
  {
    id: 'cozy_cafe',
    name: 'Rainy Cafe',
    mix: { cafe_ambience: 0.55, heavy_rain: 0.45 },
  },
];

const BUFFER_SECONDS = 3;

function fillNoiseBuffer(channelData, noiseType) {
  const len = channelData.length;
  if (noiseType === 'white') {
    for (let i = 0; i < len; i++) {
      channelData[i] = (Math.random() * 2 - 1) * 0.35;
    }
    return;
  }

  if (noiseType === 'pink') {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      channelData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
      b6 = white * 0.115926;
    }
    return;
  }

  if (noiseType === 'crackle') {
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.02 * white) / 1.02;
      const crackle = Math.random() < 0.0018 ? (Math.random() * 2 - 1) * 0.65 : 0;
      channelData[i] = lastOut * 1.4 + crackle;
    }
    return;
  }

  // Brown noise default
  let lastOut = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    lastOut = (lastOut + 0.02 * white) / 1.02;
    channelData[i] = lastOut * 1.8;
  }
}

export class AmbientSoundsEngine {
  constructor(audioCtxFactory = null) {
    this.audioCtxFactory = audioCtxFactory;
    this.ctx = null;
    this.masterGain = null;
    this.tracks = new Map(); // soundId -> { source, filter, lfo, lfoGain, trackGain }
    this.buffers = new Map(); // noiseType -> AudioBuffer
    this.isPlaying = false;
    this.isMuted = false;
    this.masterVolume = 0.7;
    this.duckFactor = 1.0;
    this.activeMix = {}; // { [soundId]: volume (0..1) }
  }

  _ensureContext() {
    if (this.ctx) return this.ctx;
    if (this.audioCtxFactory) {
      this.ctx = this.audioCtxFactory();
    } else if (typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (!this.ctx) return null;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);
    return this.ctx;
  }

  _getBuffer(noiseType) {
    if (this.buffers.has(noiseType)) {
      return this.buffers.get(noiseType);
    }
    const ctx = this._ensureContext();
    if (!ctx) return null;
    const sampleRate = ctx.sampleRate || 44100;
    const buffer = ctx.createBuffer(1, sampleRate * BUFFER_SECONDS, sampleRate);
    fillNoiseBuffer(buffer.getChannelData(0), noiseType);
    this.buffers.set(noiseType, buffer);
    return buffer;
  }

  _effectiveMasterGain() {
    if (!this.isPlaying || this.isMuted) return 0.0001;
    return Math.max(0.0001, Math.min(1.0, this.masterVolume * this.duckFactor));
  }

  _fadeMaster(targetValue, durationS = 0.35) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    try {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value || 0.0001, now);
      this.masterGain.gain.linearRampToValueAtTime(targetValue, now + durationS);
    } catch {
      this.masterGain.gain.value = targetValue;
    }
  }

  _startTrack(soundDef, volume) {
    const ctx = this._ensureContext();
    if (!ctx || this.tracks.has(soundDef.id)) return;

    const buffer = this._getBuffer(soundDef.noiseType);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = soundDef.filterType || 'lowpass';
    filter.frequency.setValueAtTime(soundDef.filterFreq || 1000, ctx.currentTime);
    if (filter.Q) {
      filter.Q.setValueAtTime(soundDef.q || 0.7, ctx.currentTime);
    }

    const trackGain = ctx.createGain();
    trackGain.gain.setValueAtTime(Math.max(0.0001, volume), ctx.currentTime);

    let lfo = null;
    let lfoGain = null;
    if (soundDef.lfoFreq > 0 && soundDef.lfoDepth > 0) {
      lfo = ctx.createOscillator();
      lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(soundDef.lfoFreq, ctx.currentTime);
      lfoGain.gain.setValueAtTime(soundDef.lfoDepth, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
    }

    source.connect(filter);
    filter.connect(trackGain);
    trackGain.connect(this.masterGain);
    source.start();

    this.tracks.set(soundDef.id, { source, filter, lfo, lfoGain, trackGain });
  }

  _stopTrack(soundId) {
    const node = this.tracks.get(soundId);
    if (!node) return;
    try {
      node.source.stop();
      node.source.disconnect();
      node.filter.disconnect();
      node.trackGain.disconnect();
      if (node.lfo) {
        node.lfo.stop();
        node.lfo.disconnect();
      }
      if (node.lfoGain) node.lfoGain.disconnect();
    } catch {
      // ignore already stopped nodes
    }
    this.tracks.delete(soundId);
  }

  play(mix = null) {
    if (mix) {
      this.activeMix = { ...mix };
    }
    if (Object.keys(this.activeMix).length === 0) {
      this.activeMix = { rain: 0.6 };
    }
    const ctx = this._ensureContext();
    if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      ctx.resume().catch(() => {});
    }

    this.isPlaying = true;
    for (const [soundId, vol] of Object.entries(this.activeMix)) {
      if (vol > 0) {
        const def = SOUND_LIBRARY.find((s) => s.id === soundId);
        if (def) this._startTrack(def, vol);
      }
    }
    this._fadeMaster(this._effectiveMasterGain(), 0.4);
  }

  pause() {
    this.isPlaying = false;
    this._fadeMaster(0.0001, 0.25);
    if (this.ctx && typeof this.ctx.suspend === 'function') {
      setTimeout(() => {
        if (!this.isPlaying && this.ctx && this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => {});
        }
      }, 280);
    }
  }

  stop() {
    this.isPlaying = false;
    this._fadeMaster(0.0001, 0.2);
    for (const id of Array.from(this.tracks.keys())) {
      this._stopTrack(id);
    }
  }

  setMasterVolume(vol) {
    this.masterVolume = Math.max(0, Math.min(1, Number(vol) || 0));
    if (this.isPlaying) {
      this._fadeMaster(this._effectiveMasterGain(), 0.1);
    }
  }

  setMuted(muted) {
    this.isMuted = Boolean(muted);
    if (this.isPlaying) {
      this._fadeMaster(this._effectiveMasterGain(), 0.1);
    }
  }

  setDuckFactor(factor) {
    this.duckFactor = Math.max(0, Math.min(1, Number(factor)));
    if (this.isPlaying) {
      this._fadeMaster(this._effectiveMasterGain(), 0.3);
    }
  }

  setSoundVolume(soundId, volume) {
    const vol = Math.max(0, Math.min(1, Number(volume) || 0));
    if (vol <= 0) {
      delete this.activeMix[soundId];
      this._stopTrack(soundId);
      return;
    }
    this.activeMix[soundId] = vol;
    const track = this.tracks.get(soundId);
    if (track && this.ctx) {
      track.trackGain.gain.setValueAtTime(vol, this.ctx.currentTime);
    } else if (this.isPlaying) {
      const def = SOUND_LIBRARY.find((s) => s.id === soundId);
      if (def) this._startTrack(def, vol);
    }
  }

  applyMix(mix) {
    const nextMix = { ...mix };
    for (const existingId of Array.from(this.tracks.keys())) {
      if (!nextMix[existingId]) {
        this._stopTrack(existingId);
      }
    }
    this.activeMix = nextMix;
    if (this.isPlaying) {
      for (const [id, vol] of Object.entries(nextMix)) {
        if (vol > 0) {
          const def = SOUND_LIBRARY.find((s) => s.id === id);
          if (def) {
            if (this.tracks.has(id)) {
              this.setSoundVolume(id, vol);
            } else {
              this._startTrack(def, vol);
            }
          }
        }
      }
    }
  }

  destroy() {
    this.stop();
    if (this.ctx && typeof this.ctx.close === 'function') {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this.buffers.clear();
  }
}
