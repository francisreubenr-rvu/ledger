import { describe, it, expect } from 'vitest';
import { TxnInputSchema, BulkImportSchema, HoldingInputSchema, CategorizeRequestSchema } from '@/lib/validation';

describe('TxnInputSchema', () => {
  const validTxn = {
    type: 'expense' as const,
    amount: 500,
    date: '2025-03-15',
    description: 'Swiggy order',
    category: 'Food & Dining' as const,
    method: 'UPI',
  };

  it('accepts a valid expense transaction', () => {
    const result = TxnInputSchema.parse(validTxn);
    expect(result.type).toBe('expense');
    expect(result.amount).toBe(500);
  });

  it('accepts a valid income transaction', () => {
    const txn = { ...validTxn, type: 'income' as const, category: 'Salary' as const };
    const result = TxnInputSchema.parse(txn);
    expect(result.type).toBe('income');
  });

  it('accepts a valid transfer transaction', () => {
    const txn = { ...validTxn, type: 'transfer' as const, category: 'Transfer' as const };
    const result = TxnInputSchema.parse(txn);
    expect(result.type).toBe('transfer');
  });

  it('accepts optional fields (note, id)', () => {
    const txn = {
      ...validTxn,
      note: 'Monthly groceries',
      id: '550e8400-e29b-41d4-a716-446655440000',
    };
    const result = TxnInputSchema.parse(txn);
    expect(result.note).toBe('Monthly groceries');
    expect(result.id).toBe('550e8400-e29b-41d4-a716-446655440000');
  });

  it('rejects amount of 0', () => {
    const txn = { ...validTxn, amount: 0 };
    expect(() => TxnInputSchema.parse(txn)).toThrow();
  });

  it('rejects negative amount', () => {
    const txn = { ...validTxn, amount: -100 };
    expect(() => TxnInputSchema.parse(txn)).toThrow();
  });

  it('rejects invalid date format', () => {
    const txn = { ...validTxn, date: '15-03-2025' };
    expect(() => TxnInputSchema.parse(txn)).toThrow();
  });

  it('rejects description over 80 characters', () => {
    const txn = { ...validTxn, description: 'A'.repeat(81) };
    expect(() => TxnInputSchema.parse(txn)).toThrow();
  });

  it('rejects empty description', () => {
    const txn = { ...validTxn, description: '' };
    expect(() => TxnInputSchema.parse(txn)).toThrow();
  });

  it('rejects invalid type', () => {
    const txn = { ...validTxn, type: 'invalid' };
    expect(() => TxnInputSchema.parse(txn)).toThrow();
  });

  it('rejects invalid category name', () => {
    const txn = { ...validTxn, category: 'NonExistentCategory' };
    expect(() => TxnInputSchema.parse(txn)).toThrow();
  });

  it('rejects non-UUID id', () => {
    const txn = { ...validTxn, id: 'not-a-uuid' };
    expect(() => TxnInputSchema.parse(txn)).toThrow();
  });

  it('accepts null note', () => {
    const txn = { ...validTxn, note: null };
    const result = TxnInputSchema.parse(txn);
    expect(result.note).toBeNull();
  });
});

describe('BulkImportSchema', () => {
  const validRow = {
    type: 'expense' as const,
    amount: 500,
    date: '2025-03-15',
    description: 'Swiggy order',
    category: 'Food & Dining' as const,
    method: 'UPI',
  };

  it('accepts a valid array of transactions', () => {
    const result = BulkImportSchema.parse({ rows: [validRow, validRow] });
    expect(result.rows).toHaveLength(2);
  });

  it('rejects empty array', () => {
    expect(() => BulkImportSchema.parse({ rows: [] })).toThrow();
  });

  it('rejects more than 500 rows', () => {
    const rows = Array.from({ length: 501 }, (_, i) => ({
      ...validRow,
      description: `Transaction ${i}`,
    }));
    expect(() => BulkImportSchema.parse({ rows })).toThrow();
  });

  it('accepts exactly 500 rows', () => {
    const rows = Array.from({ length: 500 }, (_, i) => ({
      ...validRow,
      description: `Transaction ${i}`,
    }));
    const result = BulkImportSchema.parse({ rows });
    expect(result.rows).toHaveLength(500);
  });
});

describe('HoldingInputSchema', () => {
  it('accepts a valid holding', () => {
    const result = HoldingInputSchema.parse({
      scheme_code: '123456',
      scheme_name: 'SBI Bluechip Fund',
      units: 100.5,
      invested: 15000,
    });
    expect(result.scheme_code).toBe('123456');
  });

  it('rejects zero units', () => {
    expect(() =>
      HoldingInputSchema.parse({
        scheme_code: '123456',
        scheme_name: 'Test Fund',
        units: 0,
        invested: 1000,
      }),
    ).toThrow();
  });

  it('rejects negative invested', () => {
    expect(() =>
      HoldingInputSchema.parse({
        scheme_code: '123456',
        scheme_name: 'Test Fund',
        units: 10,
        invested: -1000,
      }),
    ).toThrow();
  });

  it('rejects empty scheme_code', () => {
    expect(() =>
      HoldingInputSchema.parse({
        scheme_code: '',
        scheme_name: 'Test Fund',
        units: 10,
        invested: 1000,
      }),
    ).toThrow();
  });
});

describe('CategorizeRequestSchema', () => {
  it('accepts a valid categorization request', () => {
    const result = CategorizeRequestSchema.parse({
      items: [
        { id: '1', description: 'Swiggy order', amount: 500, type: 'expense' },
      ],
    });
    expect(result.items).toHaveLength(1);
  });

  it('rejects empty items array', () => {
    expect(() => CategorizeRequestSchema.parse({ items: [] })).toThrow();
  });

  it('rejects more than 200 items', () => {
    const items = Array.from({ length: 201 }, (_, i) => ({
      id: String(i),
      description: 'Test item',
      amount: 100,
    }));
    expect(() => CategorizeRequestSchema.parse({ items })).toThrow();
  });

  it('rejects item with empty description', () => {
    expect(() =>
      CategorizeRequestSchema.parse({
        items: [{ id: '1', description: '', amount: 500 }],
      }),
    ).toThrow();
  });
});
