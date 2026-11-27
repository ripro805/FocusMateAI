# Module 16 — Advanced Custom Themes

**Branch:** `module-16-advanced-custom-themes`  
**Base:** `module-15-ambient-sounds`  

---

## 1. Overview
Module 16 upgrades FocusMate AI's Cyber Dark and Low-Power appearance into a centralized CSS-variable design token system supporting 5 themes without duplicating pages or breaking existing components.

## 2. Implemented Themes (`frontend/src/lib/themes/themeConfig.js` & `frontend/src/styles/index.css`)
1. **Cyber Dark** (`cyber_dark`) — Default free theme.
2. **Light Paper** (`light_paper`) — Clean high-contrast daylight paper theme (free).
3. **Synthwave** (`synthwave`) — Neon violet & magenta theme (gated by `cosmetic_themes` entitlement).
4. **Warm Sepia** (`warm_sepia`) — Warm parchment reading theme (gated by `cosmetic_themes` entitlement).
5. **Low-Power Monochrome** (`low_power_mono`) — True-black OLED power-saving mode (free).

## 3. Entitlement & Persistence Architecture
- **`ThemeContext.jsx`:** Applies `data-theme` on `<html>` live without page reload, persists in `localStorage` (`focusmate_theme_v1`), and syncs to `Profile.settings.theme` (`ALLOWED_SETTINGS_KEYS` in `backend/accounts/models.py`).
- **Subscription Enforcement:** `resolveEffectiveTheme` checks `useEntitlements().hasFeature('cosmetic_themes')` and safely falls back to `cyber_dark` for unauthorized users.
- **Settings Integration:** `ThemeSelector.jsx` embedded inside `SettingsPanel.jsx` with swatch previews, keyboard-accessible radio group, and reduced-motion support.
