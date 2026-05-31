'use client';

import { useRef, useEffect } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Pencil, Trash2 } from 'lucide-react';
import type { Transaction, Category } from '@/types';
import { fmtINR } from '@/lib/format';

type Filter = 'all' | 'expense' | 'income' | 'transfer';

interface LedgerTableProps {
  cats: Record<string, Category>;
  allCats: string[];
  q: string;
  onSearchChange: (q: string) => void;
  cat: string;
  onCatChange: (cat: string) => void;
  filter: Filter;
  onFilterChange: (filter: Filter) => void;
  sort: string;
  onSortChange: (sort: string) => void;
  filtered: Transaction[];
  onEdit: (t: Transaction) => void;
  onDelete: (id: string) => void;
}

/* ── small presentational pieces ── */

function Eyebrow({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`inline-flex items-center gap-2.5 font-sans text-[10.5px] font-semibold uppercase tracking-[0.18em] text-muted after:h-px after:w-[34px] after:bg-[var(--accent-line)] after:content-[''] ${className}`}
    >
      {children}
    </div>
  );
}

function Row({
  t,
  cats,
  onEdit,
  onDelete,
}: {
  t: Transaction;
  cats: Record<string, Category>;
  onEdit: (t: Transaction) => void;
  onDelete: (id: string) => void;
}) {
  const meta = cats[t.category];
  const sign = t.type === 'income' ? '+' : t.type === 'transfer' ? '' : '−';
  const amtColor =
    t.type === 'income' ? 'text-green' : t.type === 'transfer' ? 'text-muted' : 'text-ink';
  const badge =
    t.type === 'income' ? (
      <span className="inline-flex items-center gap-1 rounded-full border border-[oklch(50%_0.125_150/0.25)] bg-[var(--green-dim)] px-2.5 py-0.5 text-[11px] font-semibold text-green">
        {meta?.emoji} {t.category}
      </span>
    ) : t.type === 'transfer' ? (
      <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-[var(--border)] bg-[var(--surface3)] px-2.5 py-0.5 text-[11px] font-medium text-muted">
        {meta?.emoji} {t.category}
      </span>
    ) : (
      <span
        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
        style={{
          background: `${meta?.color}15`,
          color: meta?.color,
          border: `1px solid ${meta?.color}30`,
        }}
      >
        {meta?.emoji} {t.category}
      </span>
    );
  return (
    <div role="row" className="grid grid-cols-[minmax(0,1fr)_auto_auto_100px_70px] border-b border-[var(--border2)] transition hover:bg-[var(--surface2)]">
      <div role="cell" className="min-w-0 px-4 py-3">
        <div className="overflow-hidden text-ellipsis whitespace-nowrap text-[13px] font-semibold text-ink">
          {t.description}
        </div>
        {t.method && (
          <div className="mt-0.5 font-mono text-[10px] text-muted">{t.method}</div>
        )}
      </div>
      <div role="cell" className="px-4 py-3">{badge}</div>
      <div role="cell"
        className={`whitespace-nowrap px-4 py-3 font-mono text-[13px] font-medium ${amtColor}`}
      >
        {sign}₹{fmtINR(t.amount)}
      </div>
      <div role="cell" className="max-w-[100px] truncate px-4 py-3 text-[11px] text-muted" title={t.note || ''}>
        {t.note || '—'}
      </div>
      <div role="cell" className="whitespace-nowrap px-4 py-3">
        <button
          onClick={() => onEdit(t)}
          aria-label="Edit"
          className="rounded-[7px] p-1.5 text-muted2 transition hover:bg-surface3 hover:text-ink"
        >
          <Pencil size={13} />
        </button>
        <button
          onClick={() => onDelete(t.id)}
          aria-label="Delete"
          className="rounded-[7px] p-1.5 text-muted2 transition hover:bg-[var(--red-dim)] hover:text-red"
        >
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}

/* ── component ── */

export function LedgerTable({
  cats,
  allCats,
  q,
  onSearchChange,
  cat,
  onCatChange,
  filter,
  onFilterChange,
  sort,
  onSortChange,
  filtered,
  onEdit,
  onDelete,
}: LedgerTableProps) {
  const parentRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 48,
    overscan: 5,
  });

  // Scroll to top when filters change
  useEffect(() => {
    virtualizer.scrollToOffset(0);
  }, [q, cat, filter, sort, virtualizer]);

  return (
    <div className="paper-sheet ledger-panel relative overflow-hidden rounded-[22px]">
      <div className="px-7 pb-0 pt-6 pl-[50px]">
        <Eyebrow className="mb-4">Ledger</Eyebrow>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <input
            value={q}
            onChange={e => onSearchChange(e.target.value)}
            placeholder="Search…"
            aria-label="Search transactions"
            className="min-w-[140px] max-w-[250px] flex-1 rounded-[11px] border border-[var(--border)] bg-surface2 px-3 py-2 text-xs text-ink outline-none focus:border-accent"
          />
          <select
            value={cat}
            onChange={e => onCatChange(e.target.value)}
            className="rounded-[11px] border border-[var(--border)] bg-surface2 px-3 py-2 text-xs text-ink outline-none focus:border-accent"
          >
            <option value="">All categories</option>
            {allCats.map(c => (
              <option key={c} value={c}>
                {cats[c]?.emoji || ''} {c}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={e => onSortChange(e.target.value)}
            className="rounded-[11px] border border-[var(--border)] bg-surface2 px-3 py-2 text-xs text-ink outline-none focus:border-accent"
          >
            <option value="date-desc">Newest</option>
            <option value="date-asc">Oldest</option>
            <option value="amount-desc">Highest</option>
            <option value="amount-asc">Lowest</option>
          </select>
          <div className="flex gap-0.5 rounded-full bg-surface3 p-0.5">
            {(['all', 'expense', 'income', 'transfer'] as Filter[]).map(f => (
              <button
                key={f}
                onClick={() => onFilterChange(f)}
                className={`rounded-full px-3.5 py-1.5 text-[11.5px] font-medium capitalize transition ${filter === f ? 'bg-surface text-accent-ink shadow-sm' : 'text-muted hover:text-ink'}`}
              >
                {f === 'all' ? 'All' : f === 'expense' ? 'Spending' : f === 'income' ? 'Income' : 'Transfers'}
              </button>
            ))}
          </div>
        </div>
        <div className="mb-2 font-mono text-[11px] text-muted2" aria-live="polite">
          {filtered.length} entr{filtered.length === 1 ? 'y' : 'ies'}
        </div>
      </div>

      <div
        ref={parentRef}
        className="overflow-y-auto pl-[50px] sm:h-[500px] h-[400px]"
      >
        {filtered.length === 0 ? (
          <div className="px-6 py-16 text-center text-muted">
            <div className="font-display text-[21px] italic text-ink">Nothing this month</div>
            <div className="mt-2 text-[13px]">
              Use the month arrows to browse Dec 2025 – Apr 2026.
            </div>
          </div>
        ) : (
          <div>
            {/* Header */}
            <div role="row" className="grid grid-cols-[minmax(0,1fr)_auto_auto_100px_70px] border-b-[1.5px] border-[var(--border)]">
              {['Description', 'Category', 'Amount', 'Note', ''].map((h, i) => (
                <div
                  key={i}
                  role="columnheader"
                  className="whitespace-nowrap px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-[0.1em] text-muted"
                >
                  {h}
                </div>
              ))}
            </div>
            {/* Virtualized rows */}
            <div style={{ height: `${virtualizer.getTotalSize()}px`, position: 'relative' }}>
              {virtualizer.getVirtualItems().map(virtualItem => (
                <div
                  key={virtualItem.key}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: `${virtualItem.size}px`,
                    transform: `translateY(${virtualItem.start}px)`,
                  }}
                >
                  <Row
                    t={filtered[virtualItem.index]}
                    cats={cats}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
