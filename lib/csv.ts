import Papa from 'papaparse';
import type { TxnType, TxnMethod } from '@/types';
import { keywordCategorize, looksLikeIncome } from './autocategorize';
import { BUILT_IN_TEMPLATES, type BankTemplate } from './csv-templates';

export interface ParsedRow {
  id: string;
  date: string;          // YYYY-MM-DD
  description: string;
  amount: number;        // always positive
  type: TxnType;
  category: string;      // keyword guess (AI refines later)
  method: TxnMethod;
  note: string;
  raw: string;
  dedup_key: string;
}

function parseDDMMYYYY(s: string): string {
  const m = s.trim().match(/(\d{1,2})[/\-](\d{1,2})[/\-](\d{2,4})/);
  if (!m) return '';
  let [, d, mo, y] = m;
  if (y.length === 2) y = '20' + y;
  return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
}
function parseYYYYMMDD(s: string): string {
  const m = s.trim().match(/(\d{4})[/\-](\d{1,2})[/\-](\d{1,2})/);
  if (!m) return '';
  const [, y, mo, d] = m;
  return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
}
function parseMMDDYYYY(s: string): string {
  const m = s.trim().match(/(\d{1,2})[/\-](\d{1,2})[/\-](\d{2,4})/);
  if (!m) return '';
  let [, mo, d, y] = m;
  if (y.length === 2) y = '20' + y;
  return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
}
function autoDate(s: string): string {
  for (const p of [parseDDMMYYYY, parseYYYYMMDD, parseMMDDYYYY]) { const r = p(s); if (r) return r; }
  return '';
}
function cleanAmount(s: string): number {
  if (!s || !s.trim() || s.trim() === '-') return 0;
  const n = parseFloat(s.replace(/[₹,\s]/g, '').trim());
  return isNaN(n) ? 0 : Math.abs(n);
}
function findCol(headers: string[], candidates: string[]): string | null {
  for (const c of candidates) { const f = headers.find((h) => h.trim().toLowerCase() === c.toLowerCase()); if (f) return f; }
  for (const c of candidates) { const f = headers.find((h) => h.trim().toLowerCase().includes(c.toLowerCase())); if (f) return f; }
  return null;
}

/**
 * Detect the bank format from the CSV headers.
 * Tries built-in templates first, then any provided custom templates.
 */
function detectBank(headers: string[], customTemplates?: BankTemplate[]): BankTemplate | null {
  const allTemplates = [...BUILT_IN_TEMPLATES, ...(customTemplates ?? [])];
  let best: { fmt: BankTemplate; score: number } | null = null;
  for (const fmt of allTemplates) {
    const score = [fmt.dateCols, fmt.descCols, fmt.debitCols, fmt.creditCols].filter((c) => findCol(headers, c)).length;
    if (!best || score > best.score) best = { fmt, score };
  }
  return best && best.score >= 2 ? best.fmt : null;
}

/**
 * Look up a template by ID (from built-in or custom templates).
 */
function resolveTemplate(templateId: string, customTemplates?: BankTemplate[]): BankTemplate | null {
  const allTemplates = [...BUILT_IN_TEMPLATES, ...(customTemplates ?? [])];
  return allTemplates.find(t => t.id === templateId) ?? null;
}

export interface ParseResult { rows: ParsedRow[]; bankName: string; skipped: number; }

/**
 * Parse a CSV string into transaction rows.
 *
 * @param text         The raw CSV text.
 * @param templateId   Optional — force a specific bank template by ID.
 *                     When omitted, auto-detects from the built-in + custom templates.
 * @param customTemplates  Optional custom bank templates to try (for auto-detect or templateId lookup).
 */
export function parseCSV(
  text: string,
  templateId?: string,
  customTemplates?: BankTemplate[],
): ParseResult {
  const { data, errors } = Papa.parse<Record<string, string>>(text, {
    header: true, skipEmptyLines: true, transformHeader: (h) => h.trim(),
  });
  if (errors.length && data.length === 0) throw new Error('Could not parse CSV: ' + errors[0]?.message);

  const headers = Object.keys(data[0] || {});

  // Resolve template
  const fmt = templateId
    ? resolveTemplate(templateId, customTemplates)
    : detectBank(headers, customTemplates);

  const dateKey = findCol(headers, fmt?.dateCols ?? ['Date', 'Txn Date', 'Transaction Date']);
  const descKey = findCol(headers, fmt?.descCols ?? ['Narration', 'Description', 'Particulars']);
  const debitKey = findCol(headers, fmt?.debitCols ?? ['Debit', 'Withdrawal', 'DR', 'Amount']);
  const creditKey = findCol(headers, fmt?.creditCols ?? ['Credit', 'Deposit', 'CR']);

  const rows: ParsedRow[] = [];
  let skipped = 0;

  for (const row of data) {
    const rawDesc = (descKey ? row[descKey] : '') || '';
    const dateStr = autoDate((dateKey ? row[dateKey] : '') || '');
    if (!dateStr || !rawDesc.trim()) { skipped++; continue; }
    const debit = cleanAmount((debitKey ? row[debitKey] : '') || '');
    const credit = cleanAmount((creditKey ? row[creditKey] : '') || '');
    if (debit === 0 && credit === 0) { skipped++; continue; }

    const isCredit = credit > 0 && credit >= debit;
    const amount = isCredit ? credit : debit;
    const isIncome = isCredit || looksLikeIncome(rawDesc);
    const type: TxnType = isIncome ? 'income' : 'expense';
    const description = rawDesc.trim().slice(0, 80);
    const category = type === 'income' ? 'Other Income' : keywordCategorize(rawDesc);

    rows.push({
      id: crypto.randomUUID(),
      date: dateStr, description, amount, type, category,
      method: 'UPI', note: '', raw: rawDesc,
      dedup_key: `${dateStr}|${amount}|${rawDesc.slice(0, 40)}`,
    });
  }
  return { rows, bankName: fmt?.name ?? 'Bank', skipped };
}
