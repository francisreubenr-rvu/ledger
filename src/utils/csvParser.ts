import Papa from 'papaparse';
import type { Transaction } from '../types';
import { uid } from '../formatters';
import { autoCategorize, isIncomeDesc } from './autoCategorize';

export interface ParsedRow {
  id: string;
  date: string;         // YYYY-MM-DD
  description: string;
  amount: number;       // always positive
  type: 'expense' | 'income';
  category: string;     // auto-guessed
  method: Transaction['method'];
  note: string;
  raw: string;          // original narration
}

interface BankFormat {
  name: string;
  dateCol: string[];
  descCol: string[];
  debitCol: string[];
  creditCol: string[];
  dateParser: (s: string) => string;
}

const BANKS: BankFormat[] = [
  {
    name: 'HDFC',
    dateCol:   ['Date'],
    descCol:   ['Narration'],
    debitCol:  ['Withdrawal Amt.', 'Debit Amount', 'WITHDRAWAL AMT'],
    creditCol: ['Deposit Amt.', 'Credit Amount', 'DEPOSIT AMT'],
    dateParser: parseDDMMYYYY,
  },
  {
    name: 'SBI',
    dateCol:   ['Txn Date', 'TXN DATE'],
    descCol:   ['Description', 'DESCRIPTION'],
    debitCol:  ['Debit', 'DEBIT'],
    creditCol: ['Credit', 'CREDIT'],
    dateParser: parseDDMMYYYY,
  },
  {
    name: 'ICICI',
    dateCol:   ['Transaction Date', 'TRANSACTION DATE', 'Value Date'],
    descCol:   ['Description', 'DESCRIPTION', 'Transaction Remarks'],
    debitCol:  ['Debit', 'DEBIT', 'Withdrawal (Dr)'],
    creditCol: ['Credit', 'CREDIT', 'Deposit (Cr)'],
    dateParser: parseDDMMYYYY,
  },
  {
    name: 'Kotak',
    dateCol:   ['Tran Date', 'TRAN DATE'],
    descCol:   ['Description', 'PARTICULARS'],
    debitCol:  ['Debit', 'DR', 'Debit Amount'],
    creditCol: ['Credit', 'CR', 'Credit Amount'],
    dateParser: parseDDMMYYYY,
  },
  {
    name: 'Axis',
    dateCol:   ['Tran Date', 'Transaction Date'],
    descCol:   ['PARTICULARS', 'Narration', 'Transaction Remarks'],
    debitCol:  ['DR', 'Debit'],
    creditCol: ['CR', 'Credit'],
    dateParser: parseDDMMYYYY,
  },
];

function parseDDMMYYYY(s: string): string {
  s = s.trim();
  // Handle DD/MM/YYYY, DD-MM-YYYY, DD/MM/YY
  const m = s.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
  if (!m) return '';
  let [, d, mo, y] = m;
  if (y.length === 2) y = '20' + y;
  return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
}

function parseMMDDYYYY(s: string): string {
  const m = s.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
  if (!m) return '';
  let [, mo, d, y] = m;
  if (y.length === 2) y = '20' + y;
  return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
}

function parseYYYYMMDD(s: string): string {
  s = s.trim();
  const m = s.match(/(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
  if (!m) return '';
  const [, y, mo, d] = m;
  return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
}

function cleanAmount(s: string): number {
  if (!s || s.trim() === '' || s.trim() === '-') return 0;
  const cleaned = s.replace(/[₹,\s]/g, '').trim();
  const n = parseFloat(cleaned);
  return isNaN(n) ? 0 : Math.abs(n);
}

function findCol(headers: string[], candidates: string[]): string | null {
  for (const c of candidates) {
    const found = headers.find(h => h.trim().toLowerCase() === c.toLowerCase());
    if (found) return found;
  }
  // fuzzy: partial match
  for (const c of candidates) {
    const found = headers.find(h => h.trim().toLowerCase().includes(c.toLowerCase()));
    if (found) return found;
  }
  return null;
}

function detectBank(headers: string[]): BankFormat | null {
  let best: { fmt: BankFormat; score: number } | null = null;
  for (const fmt of BANKS) {
    const dateOk   = findCol(headers, fmt.dateCol)   ? 1 : 0;
    const descOk   = findCol(headers, fmt.descCol)   ? 1 : 0;
    const debitOk  = findCol(headers, fmt.debitCol)  ? 1 : 0;
    const creditOk = findCol(headers, fmt.creditCol) ? 1 : 0;
    const score = dateOk + descOk + debitOk + creditOk;
    if (!best || score > best.score) best = { fmt, score };
  }
  return best && best.score >= 2 ? best.fmt : null;
}

function autoDateParser(s: string): string {
  // Try all parsers
  for (const p of [parseDDMMYYYY, parseYYYYMMDD, parseMMDDYYYY]) {
    const r = p(s);
    if (r && r !== 'NaN-NaN-NaN') return r;
  }
  return '';
}

export interface ParseResult {
  rows: ParsedRow[];
  bankName: string;
  skipped: number;
}

export function parseCSV(text: string): ParseResult {
  const { data, errors } = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h: string) => h.trim(),
  });

  if (errors.length && data.length === 0) {
    throw new Error('Could not parse CSV: ' + errors[0]?.message);
  }

  const headers = Object.keys(data[0] || {});
  const fmt = detectBank(headers);

  const dateKey   = fmt ? findCol(headers, fmt.dateCol)   : findCol(headers, ['Date', 'date', 'Txn Date', 'Transaction Date']);
  const descKey   = fmt ? findCol(headers, fmt.descCol)   : findCol(headers, ['Narration', 'Description', 'Particulars', 'narration']);
  const debitKey  = fmt ? findCol(headers, fmt.debitCol)  : findCol(headers, ['Debit', 'debit', 'Withdrawal', 'DR', 'Amount']);
  const creditKey = fmt ? findCol(headers, fmt.creditCol) : findCol(headers, ['Credit', 'credit', 'Deposit', 'CR']);
  const dateParse = fmt ? fmt.dateParser : autoDateParser;

  const rows: ParsedRow[] = [];
  let skipped = 0;

  for (const row of data) {
    const rawDate = dateKey ? (row[dateKey] || '') : '';
    const rawDesc = descKey ? (row[descKey] || '') : '';
    const rawDebit  = debitKey  ? (row[debitKey]  || '') : '';
    const rawCredit = creditKey ? (row[creditKey] || '') : '';

    const dateStr = dateParse(rawDate);
    if (!dateStr || !rawDesc.trim()) { skipped++; continue; }

    const debit  = cleanAmount(rawDebit);
    const credit = cleanAmount(rawCredit);

    if (debit === 0 && credit === 0) { skipped++; continue; }

    const isCredit = credit > 0 && credit >= debit;
    const amount   = isCredit ? credit : debit;
    const isIncome = isCredit || isIncomeDesc(rawDesc);
    const txType: 'expense' | 'income' = isIncome ? 'income' : 'expense';
    const category = isIncome && txType === 'income' ? 'Income' : autoCategorize(rawDesc);

    rows.push({
      id: uid(),
      date: dateStr,
      description: rawDesc.trim().slice(0, 80),
      amount,
      type: txType,
      category: txType === 'income' ? (category === 'Income' ? 'Salary' : category) : category,
      method: 'UPI',
      note: '',
      raw: rawDesc,
    });
  }

  return { rows, bankName: fmt?.name ?? 'Unknown Bank', skipped };
}
