/**
 * FocusMate AI - XP History Ledger Component
 * Paginated or scrollable list of recent XP awards and transactions.
 */

import React, { useState, useEffect } from 'react';
import * as gamificationApi from '../../api/gamification.js';

export default function XPHistoryList({ isAuthenticated = true, language = 'bn' }) {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    let isCancelled = false;

    async function loadHistory() {
      setIsLoading(true);
      try {
        const res = await gamificationApi.getXPHistory(page, 15);
        if (!isCancelled) {
          setItems(res.results || []);
          setTotalCount(res.count || 0);
        }
      } catch (err) {
        console.warn('[XPHistoryList] Error loading history:', err);
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    }

    loadHistory();
    return () => {
      isCancelled = true;
    };
  }, [page, isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 text-xs font-mono text-slate-500 text-center">
        Guest sessions do not persist a remote ledger. Log in to keep an immutable XP audit history!
      </div>
    );
  }

  const SOURCE_LABELS = {
    session_xp: { bn: 'স্টাডি সেশন', en: 'Study Session', icon: '⏱️' },
    quest_reward: { bn: 'দৈনিক কুয়েস্ট', en: 'Daily Quest', icon: '📜' },
    level_bonus: { bn: 'লেভেল বোনাস', en: 'Level Bonus', icon: '⭐' },
    streak_milestone: { bn: 'ধারাবাহিকতা মাইলফলক', en: 'Streak Milestone', icon: '🔥' },
    manual_adjust: { bn: 'সিস্টেম সমন্বয়', en: 'System Adjustment', icon: '⚙️' },
  };

  return (
    <div className="cyber-glass rounded-2xl border border-cyan-500/20 p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl">📊</span>
          <h3 className="text-sm font-mono font-bold text-white uppercase tracking-wider">
            {language === 'bn' ? 'এক্সপি হিস্ট্রি (XP Ledger)' : 'XP Ledger History'}
          </h3>
        </div>
        <span className="text-xs font-mono text-slate-400">
          Total Entries: {totalCount}
        </span>
      </div>

      {isLoading ? (
        <div className="py-8 text-center text-xs font-mono text-cyan-400 flex items-center justify-center gap-2">
          <div className="w-4 h-4 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
          <span>লোড হচ্ছে...</span>
        </div>
      ) : items.length === 0 ? (
        <div className="text-xs font-mono text-slate-500 text-center py-6">
          কোনো এক্সপি ট্রানজ্যাকশন পাওয়া যায়নি।
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {items.map((item) => {
            const meta = SOURCE_LABELS[item.source_type] || {
              bn: item.source_type,
              en: item.source_type,
              icon: '✨',
            };
            const label = language === 'bn' ? meta.bn : meta.en;

            return (
              <div
                key={item.id}
                className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between text-xs font-mono"
              >
                <div className="flex items-center gap-3">
                  <span className="text-lg">{meta.icon}</span>
                  <div>
                    <span className="font-bold text-slate-200">{label}</span>
                    <div className="text-[10px] text-slate-500">
                      {item.awarded_for_date} • {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {item.capped && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-500/30">
                      Capped
                    </span>
                  )}
                  <span className="text-sm font-bold text-cyan-400">
                    +{item.amount} XP
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination controls */}
      {totalCount > 15 && (
        <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs font-mono">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="px-3 py-1 rounded-lg border border-slate-800 text-slate-400 hover:text-white disabled:opacity-40"
          >
            &larr; পূর্ববর্তী
          </button>
          <span className="text-slate-400">পৃষ্ঠা {page}</span>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={page * 15 >= totalCount}
            className="px-3 py-1 rounded-lg border border-slate-800 text-slate-400 hover:text-white disabled:opacity-40"
          >
            পরবর্তী &rarr;
          </button>
        </div>
      )}
    </div>
  );
}
