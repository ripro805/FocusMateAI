import { describe, it, expect, vi } from 'vitest';
import {
  SOUND_LIBRARY,
  SOUND_PRESETS,
  AmbientSoundsEngine,
} from '../ambientEngine.js';

function createMockAudioContext() {
  const createGainMock = () => ({
    gain: {
      value: 0,
      setValueAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
      cancelScheduledValues: vi.fn(),
    },
    connect: vi.fn(),
    disconnect: vi.fn(),
  });

  return {
    currentTime: 0,
    sampleRate: 44100,
    state: 'running',
    destination: {},
    resume: vi.fn(() => Promise.resolve()),
    suspend: vi.fn(() => Promise.resolve()),
    close: vi.fn(() => Promise.resolve()),
    createGain: vi.fn(createGainMock),
    createBuffer: vi.fn((ch, len) => ({
      getChannelData: () => new Float32Array(len),
    })),
    createBufferSource: vi.fn(() => ({
      buffer: null,
      loop: false,
      connect: vi.fn(),
      disconnect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    })),
    createBiquadFilter: vi.fn(() => ({
      type: 'lowpass',
      frequency: { setValueAtTime: vi.fn() },
      Q: { setValueAtTime: vi.fn() },
      connect: vi.fn(),
      disconnect: vi.fn(),
    })),
    createOscillator: vi.fn(() => ({
      frequency: { setValueAtTime: vi.fn() },
      connect: vi.fn(),
      disconnect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    })),
  };
}

describe('Module 15 Ambient Sounds Engine', () => {
  it('includes all 11 required sound categories and presets', () => {
    const ids = SOUND_LIBRARY.map((s) => s.id);
    expect(ids).toEqual([
      'rain',
      'heavy_rain',
      'forest',
      'ocean_waves',
      'fireplace',
      'cafe_ambience',
      'white_noise',
      'pink_noise',
      'brown_noise',
      'wind',
      'night_ambience',
    ]);
    expect(SOUND_PRESETS.length).toBeGreaterThanOrEqual(3);
  });

  it('plays, loops, mixes multiple sounds, and cleans up resources on stop', () => {
    const mockCtx = createMockAudioContext();
    const engine = new AmbientSoundsEngine(() => mockCtx);

    engine.play({ rain: 0.6, fireplace: 0.4 });
    expect(engine.isPlaying).toBe(true);
    expect(engine.tracks.size).toBe(2);

    // Every source must loop seamlessly
    for (const track of engine.tracks.values()) {
      expect(track.source.loop).toBe(true);
    }

    // Adjusting individual volume & muting
    engine.setSoundVolume('rain', 0.8);
    expect(engine.activeMix.rain).toBe(0.8);
    engine.setMuted(true);
    expect(engine.isMuted).toBe(true);

    // Ducking for breaks
    engine.setMuted(false);
    engine.setDuckFactor(0.3);
    expect(engine.duckFactor).toBe(0.3);

    // Stop releases all active track nodes
    engine.stop();
    expect(engine.isPlaying).toBe(false);
    expect(engine.tracks.size).toBe(0);
  });
});
