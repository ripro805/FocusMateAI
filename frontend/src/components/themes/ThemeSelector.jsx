import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { DEFAULT_THEME_ID } from '../../lib/themes/themeConfig';

export default function ThemeSelector() {
  const { themes, activeTheme, hasCosmeticThemes, setTheme } = useTheme();
  const [notice, setNotice] = useState(null);

  async function handleSelect(theme) {
    setNotice(null);
    const res = await setTheme(theme.id);
    if (!res.ok && res.reason === 'entitlement_required') {
      setNotice('Upgrade to a Study Pass to unlock Synthwave and Warm Sepia themes.');
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">
          Theme & Appearance
        </span>
        {activeTheme !== DEFAULT_THEME_ID && (
          <button
            type="button"
            onClick={() => setTheme(DEFAULT_THEME_ID)}
            className="text-[11px] text-cyan-400 hover:underline"
          >
            Default (Cyber Dark)
          </button>
        )}
      </div>

      {notice && (
        <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300 flex items-center justify-between gap-2">
          <span>{notice}</span>
          <Link to="/app/upgrade" className="underline font-bold text-amber-200 shrink-0">
            Upgrade
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-2" role="radiogroup" aria-label="Application Themes">
        {themes.map((theme) => {
          const isSelected = activeTheme === theme.id;
          const isLocked = theme.requiresEntitlement && !hasCosmeticThemes;

          return (
            <button
              key={theme.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => handleSelect(theme)}
              className={`w-full text-left p-2.5 rounded-xl border transition flex items-center justify-between gap-3 ${
                isSelected
                  ? 'border-cyan-400 bg-cyan-500/10 ring-1 ring-cyan-400/50'
                  : 'border-slate-700/70 bg-slate-900/60 hover:border-slate-600'
              }`}
            >
              <div className="min-w-0">
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <span>{theme.name}</span>
                  {isLocked && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono">
                      🔒 Pass
                    </span>
                  )}
                  {isSelected && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-mono">
                      Active
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400 truncate">{theme.description}</div>
              </div>

              <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                {theme.swatches.map((hex, i) => (
                  <span
                    key={i}
                    style={{ backgroundColor: hex }}
                    className="w-3.5 h-3.5 rounded-full border border-white/20"
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
