'use client';

import { useMemo, useState } from 'react';
import type { Transaction } from '@/types';
import { detectRecurring, type RecurringPattern } from '@/lib/recurring';
import { fmtINR } from '@/lib/format';

function confidenceColor(confidence: number): string {
  if (confidence >= 0.8) return 'text-emerald-600 bg-emerald-50';
  if (confidence >= 0.6) return 'text-amber-600 bg-amber-50';
  return 'text-slate-500 bg-slate-100';
}

function confidenceLabel(confidence: number): string {
  if (confidence >= 0.8) return 'High';
  if (confidence >= 0.6) return 'Medium';
  return 'Low';
}

function RecurringCard({ pattern }: { pattern: RecurringPattern }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-[var(--border2)] bg-surface2 px-3.5 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-[13px] font-medium text-ink">
            {pattern.description}
          </span>
          <span
            className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${confidenceColor(pattern.confidence)}`}
          >
            {confidenceLabel(pattern.confidence)}
          </span>
        </div>
        <div className="mt-1 flex items-center gap-3 text-[11px] text-muted">
          <span className="font-mono font-medium text-ink">
            ₹{fmtINR(pattern.amount)}
          </span>
          <span>{pattern.frequency === 'monthly' ? 'Monthly' : 'Weekly'}</span>
          <span>{pattern.occurrences.length}x</span>
        </div>
      </div>
      <button
        disabled
        title="Coming soon"
        className="ml-3 shrink-0 rounded-lg border border-[var(--border2)] px-2.5 py-1.5 text-[10px] font-semibold text-muted transition hover:border-accent hover:text-accent disabled:opacity-40 disabled:cursor-not-allowed"
      >
        Create rule
      </button>
    </div>
  );
}

export function RecurringSection({ transactions }: { transactions: Transaction[] }) {
  const [showAll, setShowAll] = useState(false);

  const patterns = useMemo(
    () => detectRecurring(transactions),
    [transactions],
  );

  // Stop here if nothing was detected
  if (patterns.length === 0) return null;

  const display = showAll ? patterns : patterns.slice(0, 3);

  return (
    <div className="mb-[22px] border-b border-[var(--border2)] pb-[22px] last:mb-0 last:border-b-0 last:pb-0">
      <div className="mb-3.5 font-sans text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
        Recurring payments
      </div>

      <div className="space-y-2.5">
        {display.map((p, i) => (
          <RecurringCard key={`${p.description}-${i}`} pattern={p} />
        ))}
      </div>

      {patterns.length > 3 && (
        <button
          onClick={() => setShowAll((v) => !v)}
          className="mt-3 text-[11px] font-semibold text-accent hover:underline"
        >
          {showAll
            ? 'Show less'
            : `Show ${patterns.length - 3} more patterns`}
        </button>
      )}
    </div>
  );
}
