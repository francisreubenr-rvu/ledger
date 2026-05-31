import type { Transaction } from '@/types';

/**
 * Generates a QIF (Quicken Interchange Format) string from transactions.
 * Compatible with YNAB, Quicken, and most personal finance apps.
 *
 * Format:
 *   !Type:Bank          (header)
 *   D{date}             (date in MM/DD/YYYY)
 *   T{amount}           (positive=income, negative=expense)
 *   P{description}      (payee)
 *   M{note}             (memo)
 *   L{category}         (category)
 *   ^                   (transaction separator)
 */
export function generateQIF(transactions: Transaction[]): string {
  const lines: string[] = ['!Type:Bank'];

  for (const t of transactions) {
    // QIF date: MM/DD/YYYY
    const parts = t.date.split('-'); // YYYY-MM-DD
    const qifDate = `${parts[1]}/${parts[2]}/${parts[0]}`;

    // QIF amount: positive for income, negative for expense
    const sign = t.type === 'income' ? '' : '-';
    const qifAmount = `${sign}${t.amount.toFixed(2)}`;

    lines.push(`D${qifDate}`);
    lines.push(`T${qifAmount}`);
    lines.push(`P${t.description}`);
    if (t.note) {
      lines.push(`M${t.note}`);
    }
    lines.push(`L${t.category}`);
    lines.push('^');
  }

  return lines.join('\n');
}
