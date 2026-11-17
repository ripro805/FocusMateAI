/**
 * FocusMate AI - Pomodoro Presets & Configuration
 */

export const POMODORO_PRESETS = {
  classic: {
    id: 'classic',
    name: 'Classic',
    nameBn: 'ক্লাসিক',
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    blocksBeforeLongBreak: 4,
  },
  deep: {
    id: 'deep',
    name: 'Deep Work',
    nameBn: 'ডিপ ওয়ার্ক',
    focusMinutes: 50,
    shortBreakMinutes: 10,
    longBreakMinutes: 20,
    blocksBeforeLongBreak: 3,
  },
  light: {
    id: 'light',
    name: 'Light Sprint',
    nameBn: 'লাইট স্প্রিন্ট',
    focusMinutes: 15,
    shortBreakMinutes: 3,
    longBreakMinutes: 10,
    blocksBeforeLongBreak: 4,
  },
  custom: {
    id: 'custom',
    name: 'Custom',
    nameBn: 'কাস্টম',
    focusMinutes: 30,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    blocksBeforeLongBreak: 4,
  },
};

export const CUSTOM_BOUNDS = {
  focusMinutes: { min: 10, max: 90 },
  shortBreakMinutes: { min: 3, max: 20 },
  longBreakMinutes: { min: 5, max: 45 },
  blocksBeforeLongBreak: { min: 2, max: 6 },
};
