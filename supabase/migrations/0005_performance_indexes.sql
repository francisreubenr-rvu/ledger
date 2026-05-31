-- Ledger v4 — database performance indexes
-- All use IF NOT EXISTS so they are safe to run multiple times.

-- Category filter (used for category breakdown and filtering)
create index if not exists transactions_user_category_idx on public.transactions (user_id, category);

-- Type filter (income/expense/transfer)
create index if not exists transactions_user_type_idx on public.transactions (user_id, type);

-- Date range queries (complements the existing date DESC index)
create index if not exists transactions_user_date_asc_idx on public.transactions (user_id, date asc);

-- Cursor-based pagination (coming in a future update)
create index if not exists transactions_user_created_idx on public.transactions (user_id, created_at desc);

-- Holdings lookups
create index if not exists holdings_user_idx on public.holdings (user_id);
