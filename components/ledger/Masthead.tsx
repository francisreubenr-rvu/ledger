'use client';

import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight, Upload, Plus, LogOut, Trash2, Settings, Zap } from 'lucide-react';
import Link from 'next/link';
import type { Transaction, TxnType } from '@/types';
import { ExportButton } from './ExportButton';

interface MastheadProps {
  view: string;
  allMonths: string[];
  idx: number;
  onPrev: () => void;
  onNext: () => void;
  onImport: () => void;
  onAdd: (type: TxnType) => void;
  onQuickAdd: () => void;
  onSignOut: () => void;
  onDeleteAccount: () => void;
  transactions: Transaction[];
  monthLabel: (mk: string) => string;
}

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

export function Masthead({
  view,
  allMonths,
  idx,
  onPrev,
  onNext,
  onImport,
  onAdd,
  onQuickAdd,
  onSignOut,
  onDeleteAccount,
  transactions,
  monthLabel,
}: MastheadProps) {
  const t = useTranslations();

  return (
    <header className="sticky top-0 z-[100] flex h-[60px] items-center justify-between gap-4 border-b border-[var(--border)] bg-surface/82 px-4 backdrop-blur-md sm:px-8">
      <span className="font-display text-[26px] font-medium italic leading-none text-ink">
        <em className="not-italic-0 text-accent-ink">L</em>edger
      </span>
      <div className="hidden items-center gap-2 sm:flex">
        <NavBtn onClick={onPrev} disabled={idx <= 0} label={t('ledger.previousMonth')}>
          <ChevronLeft size={14} />
        </NavBtn>
        <span className="min-w-[132px] text-center font-mono text-[12.5px] font-medium text-ink">
          {monthLabel(view)}
        </span>
        <NavBtn onClick={onNext} disabled={idx >= allMonths.length - 1} label={t('ledger.nextMonth')}>
          <ChevronRight size={14} />
        </NavBtn>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          onClick={onImport}
          title={t('ledger.importTransactions')}
          aria-label={t('ledger.importTransactions')}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-surface2 px-3 py-1.5 text-xs font-semibold text-text2 transition hover:text-ink"
        >
          <Upload size={12} />
          <span className="hidden sm:inline">{t('common.import')}</span>
        </button>
        <ExportButton transactions={transactions} />
        <div className="group relative">
          <button
            onClick={onQuickAdd}
            title="Paste a receipt (Ctrl+V) or type what you spent"
            aria-label="Quick add transaction"
            className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-[oklch(98%_0.01_196)] transition hover:bg-accent-ink"
          >
            <Zap size={12} />
            <span className="hidden sm:inline">Quick Add</span>
          </button>
          <div className="pointer-events-none absolute -top-10 left-1/2 z-[300] w-max -translate-x-1/2 whitespace-nowrap rounded-[8px] bg-[oklch(28%_0.01_60)] px-3 py-1.5 text-[11px] text-[oklch(92%_0.01_196)] opacity-0 shadow-lg transition group-hover:opacity-100">
            Paste a receipt (Ctrl+V) or type what you spent
          </div>
        </div>
        <button
          onClick={() => onAdd('income')}
          aria-label={t('ledger.addIncome')}
          className="inline-flex items-center gap-1 rounded-full border border-[oklch(50%_0.125_150/0.3)] bg-surface2 px-3 py-1.5 text-xs font-semibold text-green transition hover:bg-[var(--green-dim)]"
        >
          <Plus size={12} />
          {t('ledger.incomeLabel')}
        </button>
        <button
          onClick={() => onAdd('expense')}
          aria-label={t('ledger.addExpense')}
          className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-[oklch(98%_0.01_196)] transition hover:bg-accent-ink"
        >
          <Plus size={12} />
          {t('ledger.addExpense')}
        </button>
        <Link
          href="/settings"
          title={t('ledger.settings')}
          aria-label={t('ledger.settings')}
          className="flex h-[30px] w-[30px] items-center justify-center rounded-full text-muted transition hover:bg-surface3 hover:text-ink"
        >
          <Settings size={14} />
        </Link>
        <button
          onClick={onDeleteAccount}
          title={t('ledger.deleteAccount')}
          aria-label={t('ledger.deleteAccount')}
          className="flex h-[30px] w-[30px] items-center justify-center rounded-full text-muted transition hover:bg-[var(--red-dim)] hover:text-red"
        >
          <Trash2 size={14} />
        </button>
        <button
          onClick={onSignOut}
          title={t('ledger.signOut')}
          aria-label={t('ledger.signOut')}
          className="flex h-[30px] w-[30px] items-center justify-center rounded-full text-muted transition hover:bg-surface3 hover:text-ink"
        >
          <LogOut size={14} />
        </button>
      </div>
    </header>
  );
}
