import React, { useState } from 'react';
import { useT } from '../../i18n/I18nContext';
import { useExtension } from '../../hooks/useExtension.js';

export function ExtensionConnectCard() {
  const t = useT();
  const { isInstalled, isConnected, version, checkInstalled, setExtensionId } = useExtension();
  const [customId, setCustomId] = useState('');
  const [showConfig, setShowConfig] = useState(false);

  return (
    <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-5 shadow-lg backdrop-blur-sm">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isConnected ? 'bg-indigo-500/20 text-indigo-400' : 'bg-slate-700/50 text-slate-400'}`}>
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <div>
            <h3 className="font-semibold text-slate-100 flex items-center gap-2">
              {t('extension_companion_title', 'FocusMate Browser Companion')}
              {isConnected ? (
                <span className="px-2 py-0.5 text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full font-medium">
                  {t('connected', 'Connected')} v{version || '1.0.0'}
                </span>
              ) : (
                <span className="px-2 py-0.5 text-[10px] bg-slate-700 text-slate-400 rounded-full font-medium">
                  {t('not_detected', 'Not Detected')}
                </span>
              )}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {t('extension_companion_desc', 'Gently detects off-task web browsing during study sessions with zero network access and complete privacy.')}
            </p>
          </div>
        </div>

        <button
          onClick={checkInstalled}
          className="text-xs text-indigo-400 hover:text-indigo-300 font-medium transition-colors"
        >
          {t('refresh', 'Check Connection')}
        </button>
      </div>

      {!isConnected && (
        <div className="mt-4 pt-4 border-t border-slate-700/60 text-xs text-slate-300 space-y-2">
          <p className="font-medium text-slate-200">{t('how_to_install_extension', 'To install the companion in Chrome or Edge:')}</p>
          <ol className="list-decimal list-inside space-y-1 text-slate-400 pl-1">
            <li>{t('step_1_ext', 'Open chrome://extensions or edge://extensions in your browser.')}</li>
            <li>{t('step_2_ext', 'Enable "Developer mode" in the top-right corner.')}</li>
            <li>{t('step_3_ext', 'Click "Load unpacked" and select the extension folder in FocusMate AI.')}</li>
          </ol>

          <div className="mt-3">
            <button
              onClick={() => setShowConfig(!showConfig)}
              className="text-slate-400 hover:text-slate-200 text-xs underline"
            >
              {showConfig ? t('hide_advanced', 'Hide advanced configuration') : t('show_advanced', 'Custom Extension ID')}
            </button>
            {showConfig && (
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  placeholder="Extension ID"
                  value={customId}
                  onChange={(e) => setCustomId(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-xs text-slate-200 flex-1"
                />
                <button
                  onClick={() => setExtensionId(customId.trim())}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1 rounded text-xs font-medium"
                >
                  {t('save', 'Save')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
