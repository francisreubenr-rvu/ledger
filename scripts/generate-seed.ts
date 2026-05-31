/**
 * Synthetic seed data generator.
 *
 * Generates 150 clearly fake (prefixed "[DEMO]") transactions
 * spanning the last 6 months from `Date.now()` so the data is
 * relative to "now" for any user who seeds.
 *
 * Replace the old `imports/statement_all_2025-12_2026-04.json`
 * which contained 430 real financial transactions.
 */

// ── Helpers ────────────────────────────────────────────────────────
function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function fmtDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function daysAgo(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

function randomDateLast6Months(): Date {
  const now = Date.now();
  const sixMonthsAgo = now - 180 * 24 * 60 * 60 * 1000;
  return new Date(sixMonthsAgo + Math.random() * (now - sixMonthsAgo));
}

function monthDate(monthsAgo: number, day: number): Date {
  const d = new Date();
  d.setMonth(d.getMonth() - monthsAgo);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return d;
}

// ── Data pools ─────────────────────────────────────────────────────

const EXPENSE_CATEGORIES = [
  'Food & Dining', 'Transport', 'Rent / Housing', 'Academics',
  'Health & Fitness', 'Utilities', 'Subscriptions', 'Entertainment',
  'Shopping', 'Savings', 'Investment', 'Other',
] as const;

const INCOME_CATEGORIES = [
  'Salary', 'Freelance', 'Investment Returns', 'Gift', 'Other Income',
] as const;

const METHODS = ['UPI', 'Cash', 'Card', 'Net Banking'] as const;

const MERCHANTS: Record<string, { names: readonly string[]; minAmount: number; maxAmount: number }> = {
  'Food & Dining': {
    names: [
      '[DEMO] Swiggy Order', '[DEMO] Zomato Delivery', '[DEMO] Zepto Groceries',
      '[DEMO] College Canteen', "[DEMO] Domino's Pizza", '[DEMO] Starbucks Coffee',
      '[DEMO] Subway Sandwich', '[DEMO] Local Tiffin Service', '[DEMO] Cafe Coffee Day',
      '[DEMO] Dosa Plaza', '[DEMO] Bawarchi Biryani', '[DEMO] Chaayos Chai',
      '[DEMO] McDelivery', '[DEMO] Ovenfresh Bakery', '[DEMO] EatFit Meals',
    ],
    minAmount: 10,
    maxAmount: 500,
  },
  Transport: {
    names: [
      '[DEMO] Uber Ride', '[DEMO] Ola Cab', '[DEMO] Auto Rickshaw',
      '[DEMO] Metro Ticket', '[DEMO] Bus Pass Renewal', '[DEMO] Petrol Pump',
      '[DEMO] Rapido Bike', '[DEMO] Ola Auto',
    ],
    minAmount: 10,
    maxAmount: 300,
  },
  'Rent / Housing': {
    names: [
      '[DEMO] Monthly Rent Payment', '[DEMO] PG Accommodation Fee',
      '[DEMO] Hostel Rent', '[DEMO] Maintenance Charges',
    ],
    minAmount: 5000,
    maxAmount: 8000,
  },
  Academics: {
    names: [
      '[DEMO] College Library Fee', '[DEMO] Stationery Shop', '[DEMO] Online Course',
      '[DEMO] Book Store Purchase', '[DEMO] Lab Fees', '[DEMO] Exam Registration',
      '[DEMO] Printz Shop', '[DEMO] Udemy Course',
    ],
    minAmount: 20,
    maxAmount: 1000,
  },
  'Health & Fitness': {
    names: [
      '[DEMO] Gym Membership', '[DEMO] Pharmacy', '[DEMO] Doctor Visit',
      '[DEMO] Health Checkup', '[DEMO] Yoga Class', '[DEMO] Protein Supplements',
    ],
    minAmount: 50,
    maxAmount: 1500,
  },
  Utilities: {
    names: [
      '[DEMO] Electricity Bill', '[DEMO] Water Bill', '[DEMO] Internet Bill',
      '[DEMO] Mobile Recharge', '[DEMO] Broadband Payment',
    ],
    minAmount: 100,
    maxAmount: 2000,
  },
  Subscriptions: {
    names: [
      '[DEMO] Netflix Subscription', '[DEMO] Spotify Premium', '[DEMO] Prime Video',
      '[DEMO] YouTube Premium', '[DEMO] iCloud Storage', '[DEMO] Notion Plus',
      '[DEMO] ChatGPT Plus',
    ],
    minAmount: 99,
    maxAmount: 999,
  },
  Entertainment: {
    names: [
      '[DEMO] Movie Ticket', '[DEMO] Gaming Subscription', '[DEMO] Concert Ticket',
      '[DEMO] PlayO Badminton', '[DEMO] Bowling Alley', '[DEMO] Treasure Hunt Event',
    ],
    minAmount: 50,
    maxAmount: 1000,
  },
  Shopping: {
    names: [
      '[DEMO] Amazon Purchase', '[DEMO] Myntra Order', '[DEMO] Flipkart Order',
      '[DEMO] Local Market', '[DEMO] Dmart Groceries', '[DEMO] Reliance Smart',
      '[DEMO] Electronics Shop',
    ],
    minAmount: 100,
    maxAmount: 5000,
  },
  Savings: {
    names: [
      '[DEMO] Savings Account Deposit', '[DEMO] Recurring Deposit',
      '[DEMO] Fixed Deposit',
    ],
    minAmount: 1000,
    maxAmount: 5000,
  },
  Investment: {
    names: [
      '[DEMO] Mutual Fund SIP', '[DEMO] Stock Purchase', '[DEMO] PPF Contribution',
      '[DEMO] NPS Contribution', '[DEMO] Gold ETF Purchase',
    ],
    minAmount: 1000,
    maxAmount: 10000,
  },
  Other: {
    names: [
      '[DEMO] Miscellaneous Expense', '[DEMO] Laundry Service',
      '[DEMO] Barber Shop', '[DEMO] Donation', '[DEMO] Pet Supplies',
    ],
    minAmount: 10,
    maxAmount: 2000,
  },
};

const INCOME_MERCHANTS: Record<string, { names: readonly string[]; minAmount: number; maxAmount: number }> = {
  Salary: {
    names: ['[DEMO] Monthly Stipend', '[DEMO] Internship Salary', '[DEMO] Part-time Job'],
    minAmount: 5000,
    maxAmount: 8000,
  },
  Freelance: {
    names: ['[DEMO] Freelance Payment', '[DEMO] Web Dev Project', '[DEMO] Design Project'],
    minAmount: 1000,
    maxAmount: 15000,
  },
  'Investment Returns': {
    names: ['[DEMO] Dividend Payout', '[DEMO] Interest Credit', '[DEMO] MF Gains'],
    minAmount: 10,
    maxAmount: 2000,
  },
  Gift: {
    names: ['[DEMO] Birthday Gift', '[DEMO] Diwali Gift', '[DEMO] Family Gift'],
    minAmount: 100,
    maxAmount: 2000,
  },
  'Other Income': {
    names: ['[DEMO] UPI Cashback', '[DEMO] Refund', '[DEMO] Friend Reimbursement'],
    minAmount: 10,
    maxAmount: 5000,
  },
};

const TRANSFER_MERCHANTS = [
  '[DEMO] UPI Transfer to Friend',
  '[DEMO] UPI Transfer from Friend',
  '[DEMO] Wallet Top-up',
  '[DEMO] Account Transfer',
  '[DEMO] Bill Split Payment',
] as const;

// ── Weighted method distribution (UPI-heavy for Indian context) ────
const METHOD_POOL: Array<(typeof METHODS)[number]> = [
  'UPI', 'UPI', 'UPI', 'UPI', 'UPI', 'UPI', 'UPI',
  'Card', 'Card', 'Card',
  'Cash', 'Cash',
  'Net Banking',
];

// ── Category weight for expense distribution ──────────────────────
const EXPENSE_WEIGHTS: Array<(typeof EXPENSE_CATEGORIES)[number]> = [
  'Food & Dining', 'Food & Dining', 'Food & Dining', 'Food & Dining', 'Food & Dining',
  'Transport', 'Transport', 'Transport',
  'Academics', 'Academics', 'Academics',
  'Shopping', 'Shopping',
  'Entertainment',
  'Health & Fitness',
  'Utilities',
  'Subscriptions',
  'Savings',
  'Investment',
  'Other',
];

// ── Generator ──────────────────────────────────────────────────────

export interface SeedRow {
  id: string;
  type: 'expense' | 'income' | 'transfer';
  amount: number;
  date: string;
  description: string;
  category: string;
  method: 'UPI' | 'Cash' | 'Card' | 'Net Banking';
  note: string | null;
}

function generateTransactions(): SeedRow[] {
  const txns: SeedRow[] = [];
  let seq = 0;

  // ── 1. Monthly salary/stipend (6 months, on the 1st) ────────────
  for (let monthOffset = 5; monthOffset >= 0; monthOffset--) {
    const d = monthDate(monthOffset, 1);
    if (d > new Date()) continue;
    seq++;
    const merchant = pick(INCOME_MERCHANTS.Salary.names);
    txns.push({
      id: `seed_${String(seq).padStart(4, '0')}`,
      type: 'income',
      amount: round2(randInt(6000, 8000) + Math.random() * 1000),
      date: fmtDate(d),
      description: merchant,
      category: 'Salary',
      method: 'UPI',
      note: '[DEMO] Monthly stipend credited via UPI',
    });

    // Add one investment and one savings per month (typical for a disciplined student)
    seq++;
    txns.push({
      id: `seed_${String(seq).padStart(4, '0')}`,
      type: 'expense',
      amount: round2(randInt(1000, 3000)),
      date: fmtDate(new Date(d.getTime() + 2 * 24 * 60 * 60 * 1000)),
      description: pick(MERCHANTS.Investment.names),
      category: 'Investment',
      method: 'Net Banking',
      note: '[DEMO] Monthly SIP investment',
    });

    seq++;
    txns.push({
      id: `seed_${String(seq).padStart(4, '0')}`,
      type: 'expense',
      amount: round2(randInt(1000, 2000)),
      date: fmtDate(new Date(d.getTime() + 3 * 24 * 60 * 60 * 1000)),
      description: pick(MERCHANTS.Savings.names),
      category: 'Savings',
      method: 'UPI',
      note: '[DEMO] Monthly savings deposit',
    });

    // Rent on the 5th of each month
    seq++;
    txns.push({
      id: `seed_${String(seq).padStart(4, '0')}`,
      type: 'expense',
      amount: round2(randInt(5500, 7500)),
      date: fmtDate(new Date(d.getFullYear(), d.getMonth(), 5)),
      description: pick(MERCHANTS['Rent / Housing'].names),
      category: 'Rent / Housing',
      method: 'UPI',
      note: '[DEMO] Monthly rent paid',
    });
  }

  // ── 2. Expense transactions (daily-regular spend) ──────────────
  const expenseCount = 70;
  for (let i = 0; i < expenseCount; i++) {
    seq++;
    const cat = pick(EXPENSE_WEIGHTS);
    const def = MERCHANTS[cat];
    const desc = pick(def.names);
    const amount = round2(randInt(def.minAmount, def.maxAmount));

    txns.push({
      id: `seed_${String(seq).padStart(4, '0')}`,
      type: 'expense',
      amount,
      date: fmtDate(randomDateLast6Months()),
      description: desc,
      category: cat,
      method: pick(METHOD_POOL),
      note: Math.random() > 0.4 ? `[DEMO] ${cat.toLowerCase()} via UPI` : null,
    });
  }

  // ── 3. Income transactions (freelance, gifts, etc.) ────────────
  const incomeCount = 20;
  for (let i = 0; i < incomeCount; i++) {
    seq++;
    const cat = pick(INCOME_CATEGORIES.filter((c) => c !== 'Salary'));
    const def = INCOME_MERCHANTS[cat];
    const desc = pick(def.names);
    const amount = round2(randInt(def.minAmount, def.maxAmount));

    txns.push({
      id: `seed_${String(seq).padStart(4, '0')}`,
      type: 'income',
      amount,
      date: fmtDate(randomDateLast6Months()),
      description: desc,
      category: cat,
      method: pick(METHOD_POOL),
      note: Math.random() > 0.5 ? `[DEMO] ${cat.toLowerCase()} credited` : null,
    });
  }

  // ── 4. Transfer transactions (between accounts / friends) ──────
  const transferCount = 24;
  for (let i = 0; i < transferCount; i++) {
    seq++;
    const desc = pick(TRANSFER_MERCHANTS);
    const amount = round2(randInt(50, 10000));
    const isOutgoing = Math.random() > 0.5;

    txns.push({
      id: `seed_${String(seq).padStart(4, '0')}`,
      type: 'transfer',
      amount,
      date: fmtDate(randomDateLast6Months()),
      description: isOutgoing ? desc : desc.replace(' to ', ' from '),
      category: 'Transfer',
      method: pick(METHOD_POOL),
      note: Math.random() > 0.5 ? '[DEMO] UPI transfer' : null,
    });
  }

  return txns;
}

const seed = generateTransactions();
export default seed;
