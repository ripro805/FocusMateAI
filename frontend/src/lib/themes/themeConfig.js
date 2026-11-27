/**
 * FocusMate AI - Module 16 Theme Configuration & Design Tokens
 */

export const DEFAULT_THEME_ID = 'cyber_dark';
export const THEME_STORAGE_KEY = 'focusmate_theme_v1';

export const THEMES = [
  {
    id: 'cyber_dark',
    name: 'Cyber Dark',
    nameBn: 'সাইবার ডার্ক',
    description: 'Default futuristic deep navy with cyan & indigo accents',
    requiresEntitlement: false,
    isLight: false,
    swatches: ['#05060f', '#0b1020', '#22d3ee', '#818cf8'],
  },
  {
    id: 'light_paper',
    name: 'Light Paper',
    nameBn: 'লাইট পেপার',
    description: 'Clean high-contrast daylight paper workspace',
    requiresEntitlement: false,
    isLight: true,
    swatches: ['#f8fafc', '#ffffff', '#0284c7', '#4f46e5'],
  },
  {
    id: 'synthwave',
    name: 'Synthwave',
    nameBn: 'সিন্থওয়েভ',
    description: 'Vibrant retro neon violet & magenta studio',
    requiresEntitlement: true,
    isLight: false,
    swatches: ['#130926', '#1f113b', '#f472b6', '#22d3ee'],
  },
  {
    id: 'warm_sepia',
    name: 'Warm Sepia',
    nameBn: 'ওয়ার্ম সেপিয়া',
    description: 'Eye-friendly warm parchment for long reading sessions',
    requiresEntitlement: true,
    isLight: true,
    swatches: ['#f4ecd8', '#fbf7ed', '#b45309', '#92400e'],
  },
  {
    id: 'low_power_mono',
    name: 'Low-Power Monochrome',
    nameBn: 'লো-পাওয়ার মনোক্রোম',
    description: 'True-black OLED energy saving & minimal distraction mode',
    requiresEntitlement: false,
    isLight: false,
    swatches: ['#000000', '#0a0a0a', '#d4d4d8', '#71717a'],
  },
];

export function getThemeById(themeId) {
  return THEMES.find((t) => t.id === themeId) || THEMES[0];
}

export function isThemeAllowed(themeId, hasCosmeticThemes = false) {
  const theme = getThemeById(themeId);
  if (!theme.requiresEntitlement) return true;
  return Boolean(hasCosmeticThemes);
}

export function resolveEffectiveTheme(requestedThemeId, hasCosmeticThemes = false) {
  if (!requestedThemeId) return DEFAULT_THEME_ID;
  const theme = THEMES.find((t) => t.id === requestedThemeId);
  if (!theme) return DEFAULT_THEME_ID;
  if (theme.requiresEntitlement && !hasCosmeticThemes) {
    return DEFAULT_THEME_ID;
  }
  return theme.id;
}
