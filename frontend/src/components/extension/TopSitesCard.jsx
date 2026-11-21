import React from 'react';
import { useT } from '../../i18n/I18nContext';

export function TopSitesCard({ sites = [] }) {
  const t = useT();

  if (!sites || sites.length === 0) return null;

  return (
    <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4">
      <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
        {t('top_browsed_domains', 'Top Browsed Sites (Local Device Only)')}
      </h4>
      <ul className="space-y-2 text-xs">
        {sites.map((s, idx) => (
          <li key={idx} className="flex justify-between items-center py-1 border-b border-slate-700/40 last:border-none">
            <span className="font-medium text-slate-200">{s.domain}</span>
            <span className="text-slate-400">{Math.round(s.seconds / 60)}m</span>
          </li>
        ))}
      </ul>
      <p className="text-[10px] text-slate-500 mt-2">
        {t('privacy_note_top_sites', 'Domain names are stored locally in your browser extension and never sent to our servers.')}
      </p>
    </div>
  );
}
