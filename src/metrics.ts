import type { Transaction, Settings } from './types';
import { monthKey, todayStr } from './formatters';

export function monthTransactions(txs: Transaction[], mk: string): Transaction[] {
  return txs.filter(t => monthKey(t.date) === mk);
}

export function totalIncome(txs: Transaction[]): number {
  return txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
}

export function totalExpenses(txs: Transaction[]): number {
  return txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
}

export function netCashFlow(txs: Transaction[]): number {
  return totalIncome(txs) - totalExpenses(txs);
}

export function savingsRate(txs: Transaction[], settings: Settings): number {
  const income = totalIncome(txs) || settings.monthlyIncome;
  if (income === 0) return 0;
  const expenses = totalExpenses(txs);
  return Math.max(0, ((income - expenses) / income) * 100);
}

export function categoryTotals(txs: Transaction[]): Record<string, number> {
  const map: Record<string, number> = {};
  txs.filter(t => t.type === 'expense').forEach(t => {
    map[t.category] = (map[t.category] || 0) + t.amount;
  });
  return map;
}

export interface Split5030 {
  needs: number;
  wants: number;
  savings: number;
  total: number;
}

export function split5030(txs: Transaction[], settings: Settings): Split5030 {
  const expenses = txs.filter(t => t.type === 'expense');
  let needs = 0, wants = 0, savings = 0;
  for (const t of expenses) {
    const type = settings.categoryType[t.category] || 'want';
    if (type === 'need') needs += t.amount;
    else if (type === 'want') wants += t.amount;
    else savings += t.amount;
  }
  return { needs, wants, savings, total: needs + wants + savings };
}

export interface CSPSplit {
  fixed: number;
  investment: number;
  savings: number;
  guiltFree: number;
  total: number;
}

export function cspSplit(txs: Transaction[], settings: Settings): CSPSplit {
  const expenses = txs.filter(t => t.type === 'expense');
  let fixed = 0, investment = 0, savings = 0, guiltFree = 0;
  for (const t of expenses) {
    const bucket = settings.categoryBucket[t.category] || 'guilt-free';
    if (bucket === 'fixed') fixed += t.amount;
    else if (bucket === 'investment') investment += t.amount;
    else if (bucket === 'savings') savings += t.amount;
    else guiltFree += t.amount;
  }
  return { fixed, investment, savings, guiltFree, total: fixed + investment + savings + guiltFree };
}

export function compoundPreview(monthlySurplus: number, years = 10, annualRate = 0.12): number {
  if (monthlySurplus <= 0) return 0;
  const r = annualRate / 12;
  const n = years * 12;
  return monthlySurplus * ((Math.pow(1 + r, n) - 1) / r);
}

export interface MonthlySummary {
  key: string;
  income: number;
  expenses: number;
  savings: number;
  savingsRate: number;
}

export function monthlySummaries(txs: Transaction[], settings: Settings): MonthlySummary[] {
  const keys = [...new Set(txs.map(t => monthKey(t.date)))].sort();
  return keys.map(key => {
    const mTxs = monthTransactions(txs, key);
    const income = totalIncome(mTxs) || (monthKey(todayStr()) === key ? settings.monthlyIncome : 0);
    const expenses = totalExpenses(mTxs);
    const sv = Math.max(0, income - expenses);
    const svRate = income > 0 ? (sv / income) * 100 : 0;
    return { key, income, expenses, savings: sv, savingsRate: svRate };
  });
}
