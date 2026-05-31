import { z } from 'zod';
import { validateCleanText } from '@/lib/sanitize';

// The 18 default category names from lib/categories.ts
const CATEGORY_NAMES = [
  'Food & Dining', 'Transport', 'Rent / Housing', 'Academics', 'Health & Fitness',
  'Utilities', 'Subscriptions', 'Entertainment', 'Shopping', 'Savings', 'Investment',
  'Other', 'Salary', 'Freelance', 'Investment Returns', 'Gift', 'Other Income',
  'Transfer',
] as const;

const TXN_TYPES = ['income', 'expense', 'transfer'] as const;

export const TransactionSchema = z.object({
  id: z.string().uuid().optional(),
  user_id: z.string().uuid().optional(),
  type: z.enum(TXN_TYPES),
  amount: z.number().positive('Amount must be greater than 0'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  description: z.string().min(1, 'Description is required').max(80, 'Description max 80 characters').refine(validateCleanText, 'Description contains invalid characters'),
  category: z.enum(CATEGORY_NAMES),
  method: z.string().min(1, 'Method is required'),
  note: z.string().max(500).nullable().optional().refine(
    (val) => val === null || val === undefined || validateCleanText(val),
    'Note contains invalid characters',
  ),
  source: z.enum(['manual', 'import']).optional(),
  dedup_key: z.string().max(200).nullable().optional(),
});

export const TxnInputSchema = TransactionSchema.omit({ id: true, user_id: true }).extend({
  id: z.string().uuid().optional(),
});

export const BulkImportSchema = z.object({
  rows: z.array(TxnInputSchema).min(1).max(500, 'Max 500 rows per import'),
});

export const HoldingInputSchema = z.object({
  scheme_code: z.string().min(1),
  scheme_name: z.string().min(1),
  units: z.number().positive('Units must be greater than 0'),
  invested: z.number().positive('Invested amount must be greater than 0'),
});

export const CategorizeRequestSchema = z.object({
  items: z.array(z.object({
    id: z.string().or(z.number()),
    description: z.string().min(1).refine(validateCleanText, 'Description contains invalid characters'),
    amount: z.number(),
    type: z.enum(TXN_TYPES).optional(),
    note: z.string().optional().nullable().refine(
      (val) => val === null || val === undefined || validateCleanText(val),
      'Note contains invalid characters',
    ),
  })).min(1).max(200),
});

export const NavRequestSchema = z.object({
  codes: z.string().optional(),
  q: z.string().max(100).optional(),
});
