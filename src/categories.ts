import type { CategoryMeta } from './types';

export const CATEGORIES: Record<string, CategoryMeta> = {
  'Food & Dining':    { color: '#f97316', emoji: '🍜', defaultType: 'need',   defaultBucket: 'fixed' },
  'Transport':        { color: '#06b6d4', emoji: '🚇', defaultType: 'need',   defaultBucket: 'fixed' },
  'Rent / Housing':   { color: '#8b5cf6', emoji: '🏠', defaultType: 'need',   defaultBucket: 'fixed' },
  'Academics':        { color: '#a855f7', emoji: '📚', defaultType: 'need',   defaultBucket: 'fixed' },
  'Health & Fitness': { color: '#10b981', emoji: '💪', defaultType: 'need',   defaultBucket: 'fixed' },
  'Utilities':        { color: '#6366f1', emoji: '⚡', defaultType: 'need',   defaultBucket: 'fixed' },
  'Subscriptions':    { color: '#3b82f6', emoji: '📡', defaultType: 'want',   defaultBucket: 'guilt-free' },
  'Entertainment':    { color: '#ec4899', emoji: '🎮', defaultType: 'want',   defaultBucket: 'guilt-free' },
  'Shopping':         { color: '#f59e0b', emoji: '🛍️', defaultType: 'want',   defaultBucket: 'guilt-free' },
  'Savings':          { color: '#22c55e', emoji: '🏦', defaultType: 'saving', defaultBucket: 'savings' },
  'Investment':       { color: '#14b8a6', emoji: '📈', defaultType: 'saving', defaultBucket: 'investment' },
  'Other':            { color: '#94a3b8', emoji: '📌', defaultType: 'want',   defaultBucket: 'guilt-free' },
};

export const EXPENSE_CATEGORIES = Object.keys(CATEGORIES);

export const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investment Returns', 'Gift', 'Other Income'];

export const INCOME_CATEGORY_META: Record<string, { color: string; emoji: string }> = {
  'Salary':             { color: '#22c55e', emoji: '💼' },
  'Freelance':          { color: '#10b981', emoji: '🖥️' },
  'Investment Returns': { color: '#14b8a6', emoji: '📈' },
  'Gift':               { color: '#f472b6', emoji: '🎁' },
  'Other Income':       { color: '#94a3b8', emoji: '💰' },
};
