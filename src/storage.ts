import type { Transaction, Settings } from './types';
import { CATEGORIES } from './categories';

const V2_TX_KEY       = 'ledger_v2_transactions';
const V2_SETTINGS_KEY = 'ledger_v2_settings';
const V1_KEY          = 'ledger_expenses_frr';

export function defaultSettings(): Settings {
  const categoryType: Record<string, 'need' | 'want' | 'saving'> = {};
  const categoryBucket: Record<string, 'fixed' | 'investment' | 'savings' | 'guilt-free'> = {};
  for (const [cat, meta] of Object.entries(CATEGORIES)) {
    categoryType[cat]   = meta.defaultType;
    categoryBucket[cat] = meta.defaultBucket;
  }
  return {
    monthlyIncome: 10000,   // ← pre-seeded for the student
    savingsGoal: 15,
    budgets: {
      'Food & Dining':    1500,
      'Transport':        4200, // metro + bus
      'Subscriptions':    2000, // Claude
      'Shopping':         500,
      'Entertainment':    300,
    },
    categoryType,
    categoryBucket,
    cspTargets: { fixedCosts: 62, investments: 10, savings: 8, guiltFree: 20 },
  };
}

function migrateV1(): Transaction[] {
  const raw = localStorage.getItem(V1_KEY);
  if (!raw) return [];
  try {
    const old = JSON.parse(raw) as Array<{
      id: string; amount: number; date: string;
      description: string; category: string; method: string; note?: string;
    }>;
    const migrated: Transaction[] = old.map(e => ({
      id: e.id, type: 'expense' as const, amount: e.amount, date: e.date,
      description: e.description, category: e.category,
      method: e.method as Transaction['method'], note: e.note,
    }));
    localStorage.removeItem(V1_KEY);
    return migrated;
  } catch { return []; }
}

export function loadTransactions(): Transaction[] {
  const raw = localStorage.getItem(V2_TX_KEY);
  if (!raw) {
    const migrated = migrateV1();
    if (migrated.length > 0) { localStorage.setItem(V2_TX_KEY, JSON.stringify(migrated)); return migrated; }
    return [];
  }
  try { return JSON.parse(raw) as Transaction[]; } catch { return []; }
}

export function saveTransactions(ts: Transaction[]): void {
  localStorage.setItem(V2_TX_KEY, JSON.stringify(ts));
}

export function loadSettings(): Settings {
  const raw = localStorage.getItem(V2_SETTINGS_KEY);
  if (!raw) return defaultSettings();
  try {
    const saved = JSON.parse(raw) as Partial<Settings>;
    const d = defaultSettings();
    return { ...d, ...saved, cspTargets: { ...d.cspTargets, ...(saved.cspTargets || {}) }, budgets: { ...d.budgets, ...(saved.budgets || {}) } };
  } catch { return defaultSettings(); }
}

export function saveSettings(s: Settings): void {
  localStorage.setItem(V2_SETTINGS_KEY, JSON.stringify(s));
}
