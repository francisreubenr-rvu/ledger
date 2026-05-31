import { describe, it, expect } from 'vitest';
import { TxnInputSchema, BulkImportSchema } from '@/lib/validation';

describe('TxnInputSchema (validation layer for saveTransaction)', () => {
  const validTxn = {
    type: 'expense' as const,
    amount: 500,
    date: '2025-03-15',
    description: 'Swiggy order',
    category: 'Food & Dining' as const,
    method: 'UPI',
  };

  it('valid input saves cleanly', () => {
    const result = TxnInputSchema.parse(validTxn);
    expect(result).toBeDefined();
    expect(result.type).toBe('expense');
    expect(result.amount).toBe(500);
  });

  it('valid input with all optional fields', () => {
    const result = TxnInputSchema.parse({
      ...validTxn,
      note: 'Lunch with team',
      source: 'manual',
    });
    expect(result.note).toBe('Lunch with team');
    expect(result.source).toBe('manual');
  });

  it('rejects amount <= 0', () => {
    for (const amount of [0, -1, -100]) {
      expect(() => TxnInputSchema.parse({ ...validTxn, amount })).toThrow();
    }
  });

  it('rejects invalid date format (DD/MM/YYYY)', () => {
    expect(() => TxnInputSchema.parse({ ...validTxn, date: '15/03/2025' })).toThrow();
  });

  it('rejects description over 80 chars', () => {
    expect(() =>
      TxnInputSchema.parse({ ...validTxn, description: 'X'.repeat(81) }),
    ).toThrow();
  });

  it('rejects empty description', () => {
    expect(() => TxnInputSchema.parse({ ...validTxn, description: '' })).toThrow();
  });

  it('rejects invalid transaction type', () => {
    expect(() =>
      TxnInputSchema.parse({ ...validTxn, type: 'invalid' }),
    ).toThrow();
  });

  it('rejects unknown category name', () => {
    expect(() =>
      TxnInputSchema.parse({ ...validTxn, category: 'NonExistent' }),
    ).toThrow();
  });
});

describe('BulkImportSchema (validation layer for importTransactions)', () => {
  const validRow = {
    type: 'expense' as const,
    amount: 250,
    date: '2025-03-15',
    description: 'Uber ride',
    category: 'Transport' as const,
    method: 'UPI',
  };

  it('valid array passes validation', () => {
    const result = BulkImportSchema.parse({ rows: [validRow, validRow] });
    expect(result.rows).toHaveLength(2);
  });

  it('rejects empty array', () => {
    expect(() => BulkImportSchema.parse({ rows: [] })).toThrow();
  });

  it('enforces max 500 rows limit', () => {
    const rows = Array.from({ length: 501 }, (_, i) => ({
      ...validRow,
      description: `Txn ${i}`,
    }));
    expect(() => BulkImportSchema.parse({ rows })).toThrow();
  });

  it('accepts exactly 500 rows', () => {
    const rows = Array.from({ length: 500 }, (_, i) => ({
      ...validRow,
      description: `Txn ${i}`,
    }));
    const result = BulkImportSchema.parse({ rows });
    expect(result.rows).toHaveLength(500);
  });

  it('rejects rows with invalid individual data', () => {
    expect(() =>
      BulkImportSchema.parse({
        rows: [validRow, { ...validRow, amount: -1 }],
      }),
    ).toThrow();
  });
});
