import { describe, it, expect } from 'vitest';
import {
  THEMES,
  DEFAULT_THEME_ID,
  isThemeAllowed,
  resolveEffectiveTheme,
} from '../themeConfig.js';

describe('Module 16 Advanced Custom Themes', () => {
  it('defines all 5 required themes with valid swatches', () => {
    const ids = THEMES.map((t) => t.id);
    expect(ids).toEqual([
      'cyber_dark',
      'light_paper',
      'synthwave',
      'warm_sepia',
      'low_power_mono',
    ]);
    for (const theme of THEMES) {
      expect(theme.swatches.length).toBe(4);
    }
  });

  it('enforces cosmetic_themes entitlement on premium themes and falls back safely', () => {
    expect(isThemeAllowed('cyber_dark', false)).toBe(true);
    expect(isThemeAllowed('light_paper', false)).toBe(true);
    expect(isThemeAllowed('low_power_mono', false)).toBe(true);
    expect(isThemeAllowed('synthwave', false)).toBe(false);
    expect(isThemeAllowed('warm_sepia', false)).toBe(false);

    expect(isThemeAllowed('synthwave', true)).toBe(true);
    expect(isThemeAllowed('warm_sepia', true)).toBe(true);

    expect(resolveEffectiveTheme('synthwave', false)).toBe(DEFAULT_THEME_ID);
    expect(resolveEffectiveTheme('synthwave', true)).toBe('synthwave');
    expect(resolveEffectiveTheme('nonexistent', true)).toBe(DEFAULT_THEME_ID);
  });
});
