/**
 * FocusMate AI - SessionTable Component
 * Searchable, sortable study session table with state breakdown and direct navigation to session detail.
 */
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../../i18n/I18nContext.jsx';

function formatDuration(seconds) {
  const m = Math.round(seconds / 60);
  const h = Math.floor(m / 60);
  const remM = m % 60;
  if (h > 0) return `${h}h ${remM}m`;
  return `${remM}m`;
}

export default function SessionTable({ sessions = [] }) {
  const navigate = useNavigate();
  const { locale } = useI18n();
  const isBn = locale === 'bn';
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('started_at'); // 'started_at' | 'focus_score' | 'duration_seconds'
  const [sortAsc, setSortAsc] = useState(false);

  const filtered = sessions.filter((s) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    const notesMatch = (s.notes || '').toLowerCase().includes(term);
    const subName = (s.subject_name || (s.subject && s.subject.name) || '').toLowerCase();
    return notesMatch || subName.includes(term);
  });

  const sorted = [...filtered].sort((a, b) => {
    let aVal = a[sortBy];
    let bVal = b[sortBy];
    if (sortBy === 'started_at') {
      aVal = new Date(aVal).getTime();
      bVal = new Date(bVal).getTime();
    }
    if (sortAsc) return aVal > bVal ? 1 : -1;
    return aVal < bVal ? 1 : -1;
  });

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortBy(field);
      setSortAsc(false);
    }
  };

  return (
    <div className="w-full flex flex-col gap-3">
      {/* Search Input */}
      <div className="flex items-center justify-between gap-3">
        <input
          type="text"
          placeholder={isBn ? 'নোট বা বিষয় দিয়ে ফিল্টার করুন...' : 'Filter by notes or subject...'}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full sm:w-72 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
        />
        <span className="text-xs font-mono text-slate-400">
          {isBn ? `মোট ${sorted.length} টি সেশন` : `${sorted.length} sessions`}
        </span>
      </div>

      {/* Table Container */}
      <div className="w-full overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/60">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-900/60 text-slate-400 font-mono text-[11px]">
              <th
                onClick={() => handleSort('started_at')}
                className="py-3 px-4 cursor-pointer hover:text-white"
              >
                {isBn ? 'তারিখ ও সময়' : 'Date & Time'} {sortBy === 'started_at' ? (sortAsc ? '▲' : '▼') : ''}
              </th>
              <th className="py-3 px-4">{isBn ? 'বিষয়' : 'Subject'}</th>
              <th
                onClick={() => handleSort('duration_seconds')}
                className="py-3 px-4 cursor-pointer hover:text-white"
              >
                {isBn ? 'সময়কাল' : 'Duration'} {sortBy === 'duration_seconds' ? (sortAsc ? '▲' : '▼') : ''}
              </th>
              <th
                onClick={() => handleSort('focus_score')}
                className="py-3 px-4 cursor-pointer hover:text-white"
              >
                {isBn ? 'ফোকাস স্কোর' : 'Focus Score'} {sortBy === 'focus_score' ? (sortAsc ? '▲' : '▼') : ''}
              </th>
              <th className="py-3 px-4 hidden md:table-cell">{isBn ? 'নোট' : 'Notes'}</th>
              <th className="py-3 px-4 text-right">{isBn ? 'অ্যাকশন' : 'Action'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {sorted.length === 0 ? (
              <tr>
                <td colSpan="6" className="py-8 text-center text-slate-500 font-mono">
                  {isBn ? 'কোনো স্টাডি সেশন পাওয়া যায়নি' : 'No study sessions found'}
                </td>
              </tr>
            ) : (
              sorted.map((s) => {
                const sId = s.id || s.client_id;
                const d = new Date(s.started_at);
                const dateStr = d.toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                });
                const timeStr = d.toLocaleTimeString(undefined, {
                  hour: '2-digit',
                  minute: '2-digit',
                });

                const subName = s.subject_name || (s.subject && s.subject.name) || 'সাধারণ';
                const subColor = s.subject_color || (s.subject && s.subject.color) || '#94A3B8';

                return (
                  <tr
                    key={sId}
                    onClick={() => navigate(`/dashboard/session/${sId}`)}
                    className="hover:bg-slate-900/80 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 text-white font-medium">
                      <div>{dateStr}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{timeStr}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: subColor }}
                        />
                        <span className="text-slate-200 font-medium truncate max-w-[120px]">
                          {subName}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-300">
                      {formatDuration(s.duration_seconds)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${
                          (s.focus_score || 0) >= 80
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                            : (s.focus_score || 0) >= 60
                            ? 'bg-cyan-950 text-cyan-300 border border-cyan-500/40'
                            : 'bg-rose-950 text-rose-300 border border-rose-500/40'
                        }`}
                      >
                        {s.focus_score !== null && s.focus_score !== undefined
                          ? `${s.focus_score}%`
                          : 'N/A'}
                      </span>
                    </td>
                    <td className="py-3 px-4 hidden md:table-cell text-slate-400 italic truncate max-w-[160px]">
                      {s.notes || '—'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="text-cyan-400 hover:text-cyan-300 font-mono font-semibold text-xs">
                        {isBn ? 'বিস্তারিত →' : 'Details →'}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
