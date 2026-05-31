import { describe, it, expect } from 'vitest';
import {
  monthTransactions,
  totalIncome,
  totalExpenses,
  totalTransfers,
  netCashFlow,
  savingsRate,
  categoryTotals,
  monthlySummaries,
  monthOverMonthChange,
  dailySpendingMap,
} from '@/lib/metrics';
import type { Transaction } from '@/types';

function txn(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: '1',
    type: 'expense',
    amount: 100,
    date: '2025-03-15',
    description: 'Test transaction',
    category: 'Food & Dining',
    method: 'UPI',
    ...overrides,
  };
}

describe('monthTransactions', () => {
  it('filters transactions for a given month key', () => {
    const txns = [
      txn({ date: '2025-03-01', id: '1' }),
      txn({ date: '2025-03-31', id: '2' }),
      txn({ date: '2025-04-01', id: '3' }),
    ];
    const result = monthTransactions(txns, '2025-03');
    expect(result).toHaveLength(2);
  });

  it('returns empty array for month with no transactions', () => {
    const txns = [txn({ date: '2025-03-01' })];
    expect(monthTransactions(txns, '2025-04')).toHaveLength(0);
  });

  it('returns empty array for empty input', () => {
    expect(monthTransactions([], '2025-03')).toHaveLength(0);
  });
});

describe('totalIncome', () => {
  it('sums all income transactions', () => {
    const txns = [
      txn({ type: 'income', amount: 50000, id: '1' }),
      txn({ type: 'income', amount: 10000, id: '2' }),
      txn({ type: 'expense', amount: 2000, id: '3' }),
    ];
    expect(totalIncome(txns)).toBe(60000);
  });

  it('returns 0 when no income', () => {
    const txns = [txn({ type: 'expense', amount: 2000 })];
    expect(totalIncome(txns)).toBe(0);
  });

  it('returns 0 for empty array', () => {
    expect(totalIncome([])).toBe(0);
  });
});

describe('totalExpenses', () => {
  it('sums all expense transactions', () => {
    const txns = [
      txn({ type: 'expense', amount: 2000, id: '1' }),
      txn({ type: 'expense', amount: 500, id: '2' }),
    ];
    expect(totalExpenses(txns)).toBe(2500);
  });

  it('excludes income and transfers', () => {
    const txns = [
      txn({ type: 'expense', amount: 1000, id: '1' }),
      txn({ type: 'income', amount: 50000, id: '2' }),
      txn({ type: 'transfer', amount: 5000, id: '3' }),
    ];
    expect(totalExpenses(txns)).toBe(1000);
  });
});

describe('netCashFlow', () => {
  it('calculates income minus expenses', () => {
    const txns = [
      txn({ type: 'income', amount: 50000, id: '1' }),
      txn({ type: 'expense', amount: 30000, id: '2' }),
    ];
    expect(netCashFlow(txns)).toBe(20000);
  });

  it('returns negative when spending exceeds income', () => {
    const txns = [
      txn({ type: 'income', amount: 20000, id: '1' }),
      txn({ type: 'expense', amount: 30000, id: '2' }),
    ];
    expect(netCashFlow(txns)).toBe(-10000);
  });
});

describe('savingsRate', () => {
  it('calculates savings rate percentage', () => {
    const txns = [
      txn({ type: 'income', amount: 50000, id: '1' }),
      txn({ type: 'expense', amount: 30000, id: '2' }),
    ];
    expect(savingsRate(txns)).toBe(40);
  });

  it('returns null when no income', () => {
    const txns = [txn({ type: 'expense', amount: 1000 })];
    expect(savingsRate(txns)).toBeNull();
  });

  it('returns negative when spending exceeds income', () => {
    const txns = [
      txn({ type: 'income', amount: 20000, id: '1' }),
      txn({ type: 'expense', amount: 25000, id: '2' }),
    ];
    expect(savingsRate(txns)).toBe(-25);
  });
});

describe('categoryTotals', () => {
  it('groups expense totals by category', () => {
    const txns = [
      txn({ category: 'Food & Dining', amount: 500, id: '1' }),
      txn({ category: 'Food & Dining', amount: 300, id: '2' }),
      txn({ category: 'Transport', amount: 200, id: '3' }),
    ];
    expect(categoryTotals(txns)).toEqual({
      'Food & Dining': 800,
      'Transport': 200,
    });
  });

  it('ignores income transactions', () => {
    const txns = [
      txn({ type: 'income', category: 'Salary', amount: 50000, id: '1' }),
      txn({ category: 'Food & Dining', amount: 500, id: '2' }),
    ];
    expect(categoryTotals(txns)).toEqual({ 'Food & Dining': 500 });
  });

  it('returns empty object for empty input', () => {
    expect(categoryTotals([])).toEqual({});
  });
});

describe('monthlySummaries', () => {
  it('generates summaries sorted by month key', () => {
    const txns = [
      txn({ date: '2025-01-15', type: 'income', amount: 50000, id: '1' }),
      txn({ date: '2025-01-20', amount: 10000, id: '2' }),
      txn({ date: '2025-02-10', type: 'income', amount: 50000, id: '3' }),
      txn({ date: '2025-02-15', amount: 5000, id: '4' }),
    ];
    const summaries = monthlySummaries(txns);
    expect(summaries).toHaveLength(2);
    expect(summaries[0].key).toBe('2025-01');
    expect(summaries[0].income).toBe(50000);
    expect(summaries[0].expenses).toBe(10000);
    expect(summaries[0].savingsRate).toBe(80);
    expect(summaries[1].key).toBe('2025-02');
  });

  it('returns empty array for empty input', () => {
    expect(monthlySummaries([])).toEqual([]);
  });
});

describe('monthOverMonthChange', () => {
  it('returns difference in savings rate between current and previous month', () => {
    const txns = [
      txn({ date: '2025-01-15', type: 'income', amount: 50000, id: '1' }),
      txn({ date: '2025-01-20', amount: 25000, id: '2' }),
      txn({ date: '2025-02-10', type: 'income', amount: 50000, id: '3' }),
      txn({ date: '2025-02-15', amount: 20000, id: '4' }),
    ];
    // Jan: (50k-25k)/50k = 50%, Feb: (50k-20k)/50k = 60%, difference = +10%
    expect(monthOverMonthChange(txns, '2025-02')).toBe(10);
  });

  it('returns null for first month', () => {
    const txns = [txn({ date: '2025-01-15', type: 'income', amount: 50000 })];
    expect(monthOverMonthChange(txns, '2025-01')).toBeNull();
  });
});

describe('dailySpendingMap', () => {
  it('aggregates spending by day', () => {
    const txns = [
      txn({ date: '2025-03-15', amount: 500, id: '1' }),
      txn({ date: '2025-03-15', amount: 300, id: '2' }),
      txn({ date: '2025-03-16', amount: 200, id: '3' }),
    ];
    const map = dailySpendingMap(txns);
    expect(map.get('2025-03-15')).toBe(800);
    expect(map.get('2025-03-16')).toBe(200);
  });

  it('returns empty map for empty input', () => {
    expect(dailySpendingMap([]).size).toBe(0);
  });

  it('ignores income and transfer transactions', () => {
    const txns = [
      txn({ type: 'income', amount: 50000, date: '2025-03-15', id: '1' }),
      txn({ type: 'transfer', amount: 5000, date: '2025-03-15', id: '2' }),
    ];
    expect(dailySpendingMap(txns).size).toBe(0);
  });
});
