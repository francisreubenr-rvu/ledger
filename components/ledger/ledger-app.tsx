'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { ChevronLeft, ChevronRight, Upload } from 'lucide-react';
import type { Transaction, Category, TxnType, PaymentMethod, CategoryGroup } from '@/types';
import { categoryMap } from '@/lib/categories';
import { monthKey, monthLabel, todayStr } from '@/lib/format';
import {
  monthTransactions,
  totalIncome,
  totalExpenses,
  totalTransfers,
  netCashFlow,
  savingsRate,
  monthOverMonthChange,
  monthlySummaries,
  categoryTotals,
  monthsWithData,
} from '@/lib/metrics';
import { TransactionDialog } from './transaction-dialog';
import { QuickAdd } from './QuickAdd';
import { deleteTransaction, saveTransaction, migrateSeed, signOut, deleteAccount } from '@/app/actions';
import type { Holding } from '@/lib/queries';
import { toast } from 'sonner';
import { useUndoDelete } from '@/hooks/use-undo-delete';
import { useTransactions, useCategories, useHoldings } from '@/hooks/use-ledger-data';

import { Masthead } from './Masthead';
import { HeroMetrics } from './HeroMetrics';
import { LedgerTable } from './LedgerTable';
import { DeleteConfirmDialog } from './DeleteConfirmDialog';
import { DeleteAccountDialog } from './DeleteAccountDialog';
import { ErrorBoundary } from '@/components/ErrorBoundary';

const InsightsPanel = dynamic(() => import('./InsightsPanel').then((m) => ({ default: m.InsightsPanel })), {
  loading: () => <div className="h-[400px] animate-pulse bg-muted/20 rounded-[22px]" />,
});
const ImportDialog = dynamic(() => import('./import-dialog').then((m) => ({ default: m.ImportDialog })), {
  ssr: false,
});

type Live = Holding & {
  nav: number | null;
  navDate: string | null;
  value: number;
  gain: number;
};
type Filter = 'all' | 'expense' | 'income' | 'transfer';

export function LedgerApp({
  transactions: initialTransactions,
  categories: initialCategories,
  holdings: initialHoldings = [],
  paymentMethods: initialPaymentMethods = [],
  categoryGroups: initialCategoryGroups = [],
}: {
  transactions: Transaction[];
  categories: Category[];
  holdings?: Live[];
  paymentMethods?: PaymentMethod[];
  categoryGroups?: CategoryGroup[];
}) {
  const { data: _transactions } = useTransactions(initialTransactions);
  const { data: _categories } = useCategories(initialCategories);
  const { data: _holdings } = useHoldings(initialHoldings);
  const transactions = _transactions ?? initialTransactions;
  const categories = _categories ?? initialCategories;
  const holdings = _holdings ?? initialHoldings;
  const cats = useMemo(() => categoryMap(categories), [categories]);
  const withData = useMemo(() => monthsWithData(transactions), [transactions]);
  const summaries = useMemo(() => monthlySummaries(transactions), [transactions]);

  const [view, setView] = useState(() =>
    withData.length ? withData[withData.length - 1] : monthKey(todayStr()),
  );
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [sort, setSort] = useState('date-desc');

  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [delTarget, setDelTarget] = useState<string | null>(null);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [pending, start] = useTransition();

  const openAdd = (type: TxnType) => {
    setEditing({
      id: '',
      type,
      amount: 0,
      date: todayStr(),
      description: '',
      category: '',
      method: 'UPI',
    } as Transaction);
    setDialogOpen(true);
  };
  const openEdit = (t: Transaction) => {
    setEditing(t);
    setDialogOpen(true);
  };
  const quickAddFallback = (data: Partial<Transaction>) => {
    setEditing({
      id: '',
      type: data.type || 'expense',
      amount: data.amount || 0,
      date: data.date || todayStr(),
      description: (data.description || '').slice(0, 80),
      category: data.category || '',
      method: data.method || 'UPI',
      note: data.note || '',
    } as Transaction);
    setDialogOpen(true);
  };
  const refresh = () => router.refresh();
  const { confirmDelete: undoDelete } = useUndoDelete(deleteTransaction, saveTransaction, refresh);
  const confirmDelete = () => {
    if (!delTarget) return;
    const id = delTarget;
    setDelTarget(null);
    const record = transactions.find(t => t.id === id);
    start(async () => {
      await undoDelete(id, record);
    });
  };
  const runMigrate = () =>
    start(async () => {
      try {
        const result = await migrateSeed();
        refresh();
        toast.success(`Imported ${result.added} transactions${result.added !== result.total ? ` (${result.total - result.added} duplicates skipped)` : ''}`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Migration failed');
      }
    });
  const doSignOut = () =>
    start(async () => {
      await signOut();
      router.replace('/login');
      router.refresh();
    });
  const doDeleteAccount = () =>
    start(async () => {
      try {
        await deleteAccount();
        router.replace('/login');
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to delete account.');
        setDeleteAccountOpen(false);
      }
    });

  const allMonths = useMemo(() => {
    const m = [...withData];
    const cur = monthKey(todayStr());
    if (!m.includes(cur)) m.push(cur);
    return m.sort();
  }, [withData]);
  const idx = allMonths.indexOf(view);

  const go = (d: number) => {
    const next = allMonths[idx + d];
    if (next) {
      setView(next);
    }
  };

  const moTxs = useMemo(() => monthTransactions(transactions, view), [transactions, view]);
  const income = totalIncome(moTxs);
  const spent = totalExpenses(moTxs);
  const transfers = totalTransfers(moTxs);
  const net = netCashFlow(moTxs);
  const rate = savingsRate(moTxs);
  const mom = monthOverMonthChange(transactions, view);

  // filtered + sorted ledger
  const filtered = useMemo(() => {
    let l = moTxs.filter(t => {
      const s =
        !q ||
        t.description.toLowerCase().includes(q.toLowerCase()) ||
        (t.note || '').toLowerCase().includes(q.toLowerCase());
      return s && (!cat || t.category === cat) && (filter === 'all' || t.type === filter);
    });
    l = [...l].sort((a, b) =>
      sort === 'date-asc'
        ? a.date.localeCompare(b.date)
        : sort === 'amount-desc'
          ? b.amount - a.amount
          : sort === 'amount-asc'
            ? a.amount - b.amount
            : b.date.localeCompare(a.date),
    );
    return l;
  }, [moTxs, q, cat, filter, sort]);


  // category breakdown (viewed month)
  const breakdown = useMemo(() => {
    const totals = categoryTotals(moTxs);
    const sorted = Object.entries(totals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
    const sum = sorted.reduce((s, [, v]) => s + v, 0) || 1;
    return sorted.map(([c, v]) => ({
      name: c,
      spent: v,
      pct: (v / sum) * 100,
      color: cats[c]?.color || '#7a7468',
    }));
  }, [moTxs, cats]);

  // category breakdown by groups
  const groupBreakdown = useMemo(() => {
    if (!initialCategoryGroups.length) return [];

    const totals = categoryTotals(moTxs);
    const grouped: Record<string, { spent: number; categories: string[] }> = {};
    let otherSpent = 0;

    // Build a reverse map: category → group
    const catToGroup: Record<string, CategoryGroup> = {};
    for (const g of initialCategoryGroups) {
      for (const c of g.categories) {
        catToGroup[c] = g;
      }
    }

    for (const [cat, spent] of Object.entries(totals)) {
      const group = catToGroup[cat];
      if (group) {
        const key = group.id;
        if (!grouped[key]) {
          grouped[key] = { spent: 0, categories: [] };
        }
        grouped[key].spent += spent;
        grouped[key].categories.push(cat);
      } else {
        otherSpent += spent;
      }
    }

    const entries = Object.entries(grouped)
      .sort((a, b) => b[1].spent - a[1].spent);

    // Add "Other" for ungrouped categories
    if (otherSpent > 0) {
      entries.push(['other', { spent: otherSpent, categories: [] }]);
    }

    const top = entries.slice(0, 8);
    const sum = top.reduce((s, [, v]) => s + v.spent, 0) || 1;

    return top.map(([key, val]) => {
      const group = key !== 'other' ? initialCategoryGroups.find((g) => g.id === key) : null;
      return {
        name: group ? `${group.emoji} ${group.name}` : 'Other',
        spent: val.spent,
        pct: (val.spent / sum) * 100,
        color: group?.color || '#7a7468',
      };
    });
  }, [moTxs, initialCategoryGroups]);

  // unique categories across all transactions (for the category filter)
  const allCats = [...new Set(transactions.map(t => t.category))].sort();

  return (
    <>
      <Masthead
        view={view}
        allMonths={allMonths}
        idx={idx}
        onPrev={() => go(-1)}
        onNext={() => go(1)}
        onImport={() => setImportOpen(true)}
        onAdd={openAdd}
        onQuickAdd={() => setQuickAddOpen(true)}
        onSignOut={doSignOut}
        onDeleteAccount={() => setDeleteAccountOpen(true)}
        transactions={transactions}
        monthLabel={monthLabel}
      />

      <main className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col gap-6 px-4 pb-14 pt-7 sm:px-8">
        {transactions.length === 0 && (
          <div className="paper-sheet flex flex-wrap items-center justify-between gap-3 rounded-[16px] px-5 py-4">
            <div className="text-[13px] text-muted">
              <strong className="font-semibold text-ink">
                Bring in your statement
              </strong>{' '}
              — load the segregated Dec 2025 – Apr 2026 transactions (430 entries) into your
              account.
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setImportOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-surface2 px-4 py-2 text-xs font-semibold text-text2 transition hover:text-ink"
              >
                <Upload size={12} /> Upload CSV
              </button>
              <button
                onClick={runMigrate}
                disabled={pending}
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-[oklch(98%_0.01_196)] transition hover:bg-accent-ink disabled:opacity-60"
              >
                {pending ? 'Importing…' : 'Load my statement'}
              </button>
            </div>
          </div>
        )}

        {/* mobile month nav */}
        <div className="flex items-center justify-center gap-2 sm:hidden">
          <NavBtn onClick={() => go(-1)} disabled={idx <= 0} label="Previous month">
            <ChevronLeft size={14} />
          </NavBtn>
          <span className="min-w-[132px] text-center font-mono text-[12.5px] font-medium text-ink">
            {monthLabel(view)}
          </span>
          <NavBtn onClick={() => go(1)} disabled={idx >= allMonths.length - 1} label="Next month">
            <ChevronRight size={14} />
          </NavBtn>
        </div>

        <HeroMetrics
          income={income}
          spent={spent}
          transfers={transfers}
          net={net}
          rate={rate}
          mom={mom}
          hasTransactions={moTxs.length > 0}
        />

        <div className="grid items-start gap-6 lg:grid-cols-[1fr_358px]">
          <LedgerTable
            cats={cats}
            allCats={allCats}
            q={q}
            onSearchChange={setQ}
            cat={cat}
            onCatChange={setCat}
            filter={filter}
            onFilterChange={setFilter}
            sort={sort}
            onSortChange={setSort}
            filtered={filtered}
            onEdit={openEdit}
            onDelete={setDelTarget}
          />
          <ErrorBoundary title="Insights unavailable">
            <InsightsPanel
              breakdown={breakdown}
              summaries={summaries}
              holdings={holdings}
              categoryGroups={initialCategoryGroups}
              groupBreakdown={groupBreakdown}
              transactions={transactions}
              categories={categories}
              monthLabel={monthLabel(view)}
              allMonths={allMonths}
            />
          </ErrorBoundary>
        </div>
      </main>

      <TransactionDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        initial={editing}
        categories={categories}
        paymentMethods={initialPaymentMethods}
        onSaved={refresh}
      />
      <QuickAdd
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        categories={categories}
        paymentMethods={initialPaymentMethods}
        onSaved={refresh}
        onEditFallback={quickAddFallback}
      />
      <ErrorBoundary title="Import failed">
        <ImportDialog
          open={importOpen}
          onClose={() => setImportOpen(false)}
          categories={categories}
          onDone={refresh}
        />
      </ErrorBoundary>
      <DeleteConfirmDialog
        open={delTarget !== null}
        onConfirm={confirmDelete}
        onCancel={() => setDelTarget(null)}
        pending={pending}
      />
      <DeleteAccountDialog
        open={deleteAccountOpen}
        onConfirm={doDeleteAccount}
        onCancel={() => setDeleteAccountOpen(false)}
        pending={pending}
      />
    </>
  );
}

/* ── small presentational pieces ── */
function NavBtn({
  children,
  onClick,
  disabled,
  label,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex h-[30px] w-[30px] items-center justify-center rounded-full text-muted transition hover:bg-surface3 hover:text-ink disabled:opacity-30"
    >
      {children}
    </button>
  );
}
