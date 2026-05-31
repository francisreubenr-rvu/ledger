import type { Category } from '@/types';

/** Default category palette — muted "fountain-pen inks" on warm cream paper. */
export const DEFAULT_CATEGORIES: Category[] = [
  { name: 'Food & Dining',    color: '#b5532f', emoji: '🍜', kind: 'expense' },
  { name: 'Transport',        color: '#2f7d83', emoji: '🚇', kind: 'expense' },
  { name: 'Rent / Housing',   color: '#74548a', emoji: '🏠', kind: 'expense' },
  { name: 'Academics',        color: '#4d5aa8', emoji: '📚', kind: 'expense' },
  { name: 'Health & Fitness', color: '#5b7d3f', emoji: '💪', kind: 'expense' },
  { name: 'Utilities',        color: '#4f6d8c', emoji: '⚡', kind: 'expense' },
  { name: 'Subscriptions',    color: '#3f6d9e', emoji: '📡', kind: 'expense' },
  { name: 'Entertainment',    color: '#a8517a', emoji: '🎮', kind: 'expense' },
  { name: 'Shopping',         color: '#a9772e', emoji: '🛍️', kind: 'expense' },
  { name: 'Savings',          color: '#3f7d57', emoji: '🏦', kind: 'expense' },
  { name: 'Investment',       color: '#2c7d6e', emoji: '📈', kind: 'expense' },
  { name: 'Other',            color: '#7a7468', emoji: '📌', kind: 'expense' },
  { name: 'Salary',             color: '#3f7d57', emoji: '💼', kind: 'income' },
  { name: 'Freelance',          color: '#2c7d6e', emoji: '🖥️', kind: 'income' },
  { name: 'Investment Returns', color: '#2f7d83', emoji: '📈', kind: 'income' },
  { name: 'Gift',               color: '#a8517a', emoji: '🎁', kind: 'income' },
  { name: 'Other Income',       color: '#7a7468', emoji: '💰', kind: 'income' },
  { name: 'Transfer',         color: '#7a7468', emoji: '🔁', kind: 'transfer' },
];

export function categoryMap(cats: Category[]): Record<string, Category> {
  return Object.fromEntries(cats.map(c => [c.name, c]));
}

export const EXPENSE_CATEGORIES = DEFAULT_CATEGORIES.filter(c => c.kind === 'expense').map(c => c.name);
export const INCOME_CATEGORIES = DEFAULT_CATEGORIES.filter(c => c.kind === 'income').map(c => c.name);
