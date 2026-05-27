export interface Transaction {
  id: string;
  type: 'expense' | 'income';
  amount: number; // always positive; type field determines direction
  date: string;   // YYYY-MM-DD
  description: string;
  category: string;
  method: 'UPI' | 'Cash' | 'Card' | 'Net Banking';
  note?: string;
  isRecurring?: boolean;
  tags?: string[];
}

export interface Settings {
  monthlyIncome: number;
  savingsGoal: number; // % of income to save
  budgets: Record<string, number>; // per-category monthly budget
  categoryType: Record<string, 'need' | 'want' | 'saving'>; // 50/30/20
  categoryBucket: Record<string, 'fixed' | 'investment' | 'savings' | 'guilt-free'>; // CSP
  cspTargets: {
    fixedCosts: number;
    investments: number;
    savings: number;
    guiltFree: number;
  };
}

export interface CategoryMeta {
  color: string;
  emoji: string;
  defaultType: 'need' | 'want' | 'saving';
  defaultBucket: 'fixed' | 'investment' | 'savings' | 'guilt-free';
}
