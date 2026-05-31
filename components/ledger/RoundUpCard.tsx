'use client';

import { useMemo, useState } from 'react';
import { PiggyBank, ArrowUpCircle } from 'lucide-react';
import type { Transaction } from '@/types';
import { calculateRoundUps, type RoundUpSummary } from '@/lib/roundup';
import { fmtINR } from '@/lib/format';

export function RoundUpCard({ transactions }: { transactions: Transaction[] }) {
  const [roundTo, setRoundTo] = useState<50 | 100>(50);

  const summary = useMemo(
    () => calculateRoundUps(transactions, roundTo),
    [transactions, roundTo],
  );

  // Nothing to show if no card/UPI transactions
  if (summary.transactionCount === 0) return null;

  return (
    <div className="mb-[22px] border-b border-[var(--border2)] pb-[22px]">
      <div className="mb-3.5 font-sans text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
        Round-up savings
      </div>

      <div className="rounded-xl border border-[var(--border2)] bg-surface2 p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/10">
            <PiggyBank size={18} className="text-accent" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] text-muted">You would save</div>
            <div className="mt-0.5 font-mono text-[22px] font-semibold tracking-tight text-ink">
              ₹{fmtINR(summary.totalRoundUps)}
            </div>
            <div className="mt-1 flex items-center gap-1 text-[11px] text-muted">
              <ArrowUpCircle size={12} />
              Across {summary.transactionCount} card
              {summary.transactionCount !== 1 ? ' transactions' : ' transaction'}
            </div>
          </div>
        </div>

        <div className="mt-3 flex gap-1.5">
          <button
            onClick={() => setRoundTo(50)}
            className={`flex-1 rounded-lg px-3 py-1.5 text-[10px] font-semibold transition ${
              roundTo === 50
                ? 'bg-accent text-[oklch(98%_0.01_196)]'
                : 'border border-[var(--border2)] text-muted hover:text-ink'
            }`}
          >
            Round to ₹50
          </button>
          <button
            onClick={() => setRoundTo(100)}
            className={`flex-1 rounded-lg px-3 py-1.5 text-[10px] font-semibold transition ${
              roundTo === 100
                ? 'bg-accent text-[oklch(98%_0.01_196)]'
                : 'border border-[var(--border2)] text-muted hover:text-ink'
            }`}
          >
            Round to ₹100
          </button>
        </div>
      </div>
    </div>
  );
}
