import type { Transaction } from '@/types';
import { monthKey } from './format';

// ── Honest-ledger math (ported from v3). Transfers are never counted as
//    income or expense; income is only money actually received.

export function monthTransactions(txs: Transaction[], mk: string): Transaction[] {
  return txs.filter(t => monthKey(t.date) === mk);
}

export function totalIncome(txs: Transaction[]): number {
  return txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
}

export function totalExpenses(txs: Transaction[]): number {
  return txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
}

export function totalTransfers(txs: Transaction[]): number {
  return txs.filter(t => t.type === 'transfer').reduce((s, t) => s + t.amount, 0);
}

export function netCashFlow(txs: Transaction[]): number {
  return totalIncome(txs) - totalExpenses(txs);
}

/** (income - expense) / income. null when there is no recorded income — never invented. */
export function savingsRate(txs: Transaction[]): number | null {
  const income = totalIncome(txs);
  if (income <= 0) return null;
  return ((income - totalExpenses(txs)) / income) * 100;
}

export function categoryTotals(txs: Transaction[]): Record<string, number> {
  const map: Record<string, number> = {};
  txs.filter(t => t.type === 'expense').forEach(t => {
    map[t.category] = (map[t.category] || 0) + t.amount;
  });
  return map;
}

export interface MonthlySummary {
  key: string;
  income: number;
  expenses: number;
  transfers: number;
  net: number;
  savingsRate: number | null;
}

export function monthlySummaries(txs: Transaction[]): MonthlySummary[] {
  const keys = [...new Set(txs.map(t => monthKey(t.date)))].sort();
  return keys.map(key => {
    const mTxs = monthTransactions(txs, key);
    const income = totalIncome(mTxs);
    const expenses = totalExpenses(mTxs);
    return {
      key, income, expenses,
      transfers: totalTransfers(mTxs),
      net: income - expenses,
      savingsRate: income > 0 ? ((income - expenses) / income) * 100 : null,
    };
  });
}

export function monthOverMonthChange(txs: Transaction[], mk: string): number | null {
  const summaries = monthlySummaries(txs);
  const idx = summaries.findIndex(s => s.key === mk);
  if (idx <= 0) return null;
  const cur = summaries[idx], prev = summaries[idx - 1];
  if (cur.savingsRate === null || prev.savingsRate === null) return null;
  return cur.savingsRate - prev.savingsRate;
}

export function monthsWithData(txs: Transaction[]): string[] {
  return [...new Set(txs.map(t => monthKey(t.date)))].sort();
}

export function dailySpendingMap(txs: Transaction[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const t of txs) {
    if (t.type === 'expense') {
      map.set(t.date, (map.get(t.date) ?? 0) + t.amount);
    }
  }
  return map;
}
