import { describe, it, expect } from 'vitest';
import { fmtINR, fmtDate, todayStr, monthKey, monthLabel, monthShort, uid } from '@/lib/format';

describe('fmtINR', () => {
  it('formats whole numbers with Indian grouping', () => {
    expect(fmtINR(1000)).toBe('1,000');
  });

  it('formats large numbers with Indian grouping (lakhs)', () => {
    expect(fmtINR(100000)).toBe('1,00,000');
  });

  it('formats crores', () => {
    expect(fmtINR(10000000)).toBe('1,00,00,000');
  });

  it('handles zero', () => {
    expect(fmtINR(0)).toBe('0');
  });

  it('handles decimal values', () => {
    // minimumFractionDigits=0, so 1499.5 stays as "1,499.5"
    expect(fmtINR(1499.5)).toBe('1,499.5');
  });

  it('rounds to 2 decimal places', () => {
    expect(fmtINR(99.999)).toBe('100');
  });

  it('handles negative numbers', () => {
    expect(fmtINR(-500)).toBe('-500');
  });
});

describe('monthKey', () => {
  it('extracts YYYY-MM from ISO date', () => {
    expect(monthKey('2025-03-15')).toBe('2025-03');
  });

  it('handles January correctly', () => {
    expect(monthKey('2025-01-01')).toBe('2025-01');
  });

  it('handles December correctly', () => {
    expect(monthKey('2025-12-31')).toBe('2025-12');
  });
});

describe('monthLabel', () => {
  it('returns full month name and year', () => {
    expect(monthLabel('2025-03')).toBe('March 2025');
  });

  it('handles January', () => {
    expect(monthLabel('2025-01')).toBe('January 2025');
  });
});

describe('monthShort', () => {
  it('returns short month name and 2-digit year', () => {
    const result = monthShort('2025-03');
    expect(result).toContain('Mar');
    expect(result).toContain('25');
  });
});

describe('todayStr', () => {
  it('returns YYYY-MM-DD format', () => {
    const result = todayStr();
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('uid', () => {
  it('returns a non-empty string', () => {
    expect(uid()).toBeTruthy();
  });

  it('returns unique values on successive calls', () => {
    const ids = new Set(Array.from({ length: 100 }, () => uid()));
    expect(ids.size).toBe(100);
  });
});

describe('fmtDate', () => {
  it('formats ISO date to Indian locale format', () => {
    const result = fmtDate('2025-03-15');
    expect(result).toContain('Mar');
    expect(result).toContain('2025');
    expect(result).toContain('15');
  });

  it('handles first day of month', () => {
    const result = fmtDate('2025-01-01');
    expect(result).toContain('Jan');
    expect(result).toContain('2025');
  });
});
