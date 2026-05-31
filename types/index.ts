export type TxnType = 'expense' | 'income' | 'transfer';
/** Payment method — user-defined via the payment_methods table. */
export type TxnMethod = string;

export interface Transaction {
  id: string;
  user_id?: string;
  type: TxnType;
  amount: number;       // always positive; type sets direction
  date: string;         // YYYY-MM-DD
  description: string;
  category: string;
  method: TxnMethod;
  note?: string | null;
  source?: 'manual' | 'import';
  dedup_key?: string | null;
}

export interface Category {
  id?: string;
  user_id?: string;
  name: string;
  color: string;
  emoji: string;
  kind: 'expense' | 'income' | 'transfer';
}

export interface UserPreferences {
  currency: string;
  locale: string;
  date_format: 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';
  first_day_of_month: number;
  page_size: number;
  theme: 'light' | 'dark' | 'system';
  default_view: 'month' | 'year' | 'all';
  email_digest: boolean;
  weekly_summary: boolean;
  low_balance_alert: boolean;
  low_balance_threshold: number;
}

export interface PaymentMethod {
  id: string;
  user_id?: string;
  name: string;
  icon: string;
}

export interface CategoryGroup {
  id: string;
  user_id?: string;
  name: string;
  categories: string[];
  color: string;
  emoji: string;
}
