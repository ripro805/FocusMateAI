import React from 'react';
import { useT } from '../../i18n/I18nContext';

export function WebEmptyState({ onInstallClick }) {
  const t = useT();

  return (
    <div className="border border-dashed border-slate-700 rounded-xl p-8 text-center bg-slate-900/30">
      <div className="w-12 h-12 mx-auto rounded-full bg-indigo-500/10 text-indigo-400 flex items-center justify-center mb-3">
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
        </svg>
      </div>
      <h3 className="font-medium text-slate-200 text-sm mb-1">
        {t('no_web_data_title', 'No Web Browsing Data Yet')}
      </h3>
      <p className="text-xs text-slate-400 max-w-sm mx-auto mb-4">
        {t('no_web_data_desc', 'Install the privacy-preserving companion extension to track study vs. off-task time and uncover hidden distractions.')}
      </p>
      {onInstallClick && (
        <button
          onClick={onInstallClick}
          className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-3.5 py-1.5 rounded-lg transition-colors"
        >
          {t('learn_more_or_install', 'Learn How to Install')}
        </button>
      )}
    </div>
  );
}
