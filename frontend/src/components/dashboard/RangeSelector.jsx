/**
 * FocusMate AI - RangeSelector Component
 * Multi-period button selector, subject filter dropdown, and compare-toggle.
 */
import React from 'react';
import { useI18n } from '../../i18n/I18nContext.jsx';

const RANGES = [
  { id: '7d', label: '7 দিন', labelEn: '7 Days' },
  { id: '30d', label: '30 দিন', labelEn: '30 Days' },
  { id: '90d', label: '90 দিন', labelEn: '90 Days' },
  { id: '365d', label: '1 বছর', labelEn: '1 Year' },
  { id: 'all', label: 'সব সময়', labelEn: 'All' },
];

export default function RangeSelector({
  range,
  onRangeChange,
  subjectId,
  onSubjectChange,
  subjects = [],
  comparePrevious,
  onToggleCompare,
}) {
  const { locale } = useI18n();
  const isBn = locale === 'bn';
  return (
    <div className="w-full cyber-glass rounded-2xl p-3 border border-cyan-500/20 flex flex-wrap items-center justify-between gap-3 shadow-lg shadow-cyan-950/20">
      {/* Range Pills */}
      <div className="flex items-center gap-1 bg-slate-950/70 p-1 rounded-xl border border-slate-800">
        {RANGES.map((r) => {
          const isActive = range === r.id;
          return (
            <button
              key={r.id}
              onClick={() => onRangeChange(r.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.4)]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              {isBn ? r.label : r.labelEn}
            </button>
          );
        })}
      </div>

      {/* Subject Filter & Compare Toggle */}
      <div className="flex items-center gap-3 flex-wrap">
        {/* Subject Dropdown */}
        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-400 font-mono hidden sm:inline">
            {isBn ? 'বিষয়:' : 'Subject:'}
          </label>
          <select
            value={subjectId ?? ''}
            onChange={(e) => {
              const val = e.target.value;
              onSubjectChange(val === '' ? null : val);
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-medium text-slate-200 focus:outline-none focus:border-cyan-400"
          >
            <option value="">{isBn ? 'সকল বিষয়' : 'All Subjects'}</option>
            {subjects.map((sub) => (
              <option key={sub.subject_id ?? 'no_sub'} value={sub.subject_id ?? '0'}>
                {sub.name}
              </option>
            ))}
          </select>
        </div>

        {/* Compare Toggle */}
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={comparePrevious}
            onChange={(e) => onToggleCompare(e.target.checked)}
            className="sr-only peer"
          />
          <div className="w-8 h-4 bg-slate-800 rounded-full peer peer-checked:bg-cyan-500 relative transition-all duration-200 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:after:translate-x-4" />
          <span className="text-xs text-slate-300 font-mono">
            {isBn ? 'পূর্বের সাথে তুলনা' : 'Compare previous'}
          </span>
        </label>
      </div>
    </div>
  );
}
