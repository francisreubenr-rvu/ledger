-- =============================================================
-- Supabase Migrations for Ledger v4
-- =============================================================
-- Instructions:
-- 1. Go to https://supabase.com/dashboard/project/hibnbglglovutxswirov
-- 2. Open SQL Editor
-- 3. Paste this entire file into a new query
-- 4. Run it (all 9 migrations are safe to re-run)
-- =============================================================

-- =============================================================
-- MIGRATION 0001: Initial Schema (categories, transactions, RLS)
-- =============================================================
-- Ledger v4 — schema + Row-Level Security (single/multi-user safe)

-- ── transaction type ──────────────────────────────────────────────
do $$ begin
  create type txn_type as enum ('income', 'expense', 'transfer');
exception when duplicate_object then null; end $$;

-- ── categories (per-user, customizable) ───────────────────────────
create table if not exists public.categories (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name    text not null,
  color   text not null,
  emoji   text not null default '',
  kind    text not null default 'expense' check (kind in ('expense','income','transfer')),
  unique (user_id, name)
);

-- ── transactions ──────────────────────────────────────────────────
create table if not exists public.transactions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade default auth.uid(),
  type        txn_type not null,
  amount      numeric(12,2) not null check (amount >= 0),
  date        date not null,
  description text not null default '',
  category    text not null default 'Other',
  method      text not null default 'UPI',
  note        text,
  source      text not null default 'manual' check (source in ('manual','import')),
  dedup_key   text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, dedup_key)        -- idempotent imports (NULLs allowed for manual)
);
create index if not exists transactions_user_date_idx on public.transactions (user_id, date desc);

-- ── updated_at trigger ────────────────────────────────────────────
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists trg_touch_txn on public.transactions;
create trigger trg_touch_txn before update on public.transactions
  for each row execute function public.touch_updated_at();

-- ── Row-Level Security: every row scoped to its owner ─────────────
alter table public.transactions enable row level security;
alter table public.categories   enable row level security;

drop policy if exists "own transactions" on public.transactions;
create policy "own transactions" on public.transactions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own categories" on public.categories;
create policy "own categories" on public.categories
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ── seed default categories for every new user ────────────────────
create or replace function public.seed_default_categories() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.categories (user_id, name, color, emoji, kind) values
    (new.id, 'Food & Dining','#b5532f','🍜','expense'),
    (new.id, 'Transport','#2f7d83','🚇','expense'),
    (new.id, 'Rent / Housing','#74548a','🏠','expense'),
    (new.id, 'Academics','#4d5aa8','📚','expense'),
    (new.id, 'Health & Fitness','#5b7d3f','💪','expense'),
    (new.id, 'Utilities','#4f6d8c','⚡','expense'),
    (new.id, 'Subscriptions','#3f6d9e','📡','expense'),
    (new.id, 'Entertainment','#a8517a','🎮','expense'),
    (new.id, 'Shopping','#a9772e','🛍️','expense'),
    (new.id, 'Savings','#3f7d57','🏦','expense'),
    (new.id, 'Investment','#2c7d6e','📈','expense'),
    (new.id, 'Other','#7a7468','📌','expense'),
    (new.id, 'Salary','#3f7d57','💼','income'),
    (new.id, 'Freelance','#2c7d6e','🖥️','income'),
    (new.id, 'Investment Returns','#2f7d83','📈','income'),
    (new.id, 'Gift','#a8517a','🎁','income'),
    (new.id, 'Other Income','#7a7468','💰','income'),
    (new.id, 'Transfer','#7a7468','🔁','transfer')
  on conflict (user_id, name) do nothing;
  return new;
end $$;

drop trigger if exists trg_seed_categories on auth.users;
create trigger trg_seed_categories after insert on auth.users
  for each row execute function public.seed_default_categories();

-- =============================================================
-- MIGRATION 0002: Holdings
-- =============================================================
-- Ledger v4 — mutual-fund holdings (Phase 4: real NAV-based return tracking)
-- Run in Supabase → SQL Editor after 0001_init.sql.

create table if not exists public.holdings (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade default auth.uid(),
  scheme_code text not null,            -- AMFI scheme code
  scheme_name text not null,
  units       numeric(16,4) not null check (units >= 0),
  invested    numeric(12,2) not null default 0,  -- total amount put in (cost basis)
  created_at  timestamptz not null default now(),
  unique (user_id, scheme_code)
);

alter table public.holdings enable row level security;

drop policy if exists "own holdings" on public.holdings;
create policy "own holdings" on public.holdings
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- =============================================================
-- MIGRATION 0003: Audit Log
-- =============================================================
-- Audit log for all data mutations
create table if not exists public.audit_log (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  action      text not null,          -- 'insert', 'update', 'delete'
  table_name  text not null,          -- 'transactions', 'categories', 'holdings'
  record_id   text,                   -- the id of the affected record
  old_values  jsonb,                  -- snapshot of record before mutation (null for inserts)
  new_values  jsonb,                  -- snapshot of record after mutation (null for deletes)
  created_at  timestamptz not null default now()
);

-- Enable RLS
alter table public.audit_log enable row level security;

-- Drop existing policy if re-running migration
drop policy if exists "own audit log" on public.audit_log;

create policy "own audit log" on public.audit_log
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Index for querying by user
create index if not exists audit_log_user_idx on public.audit_log (user_id, created_at desc);

-- =============================================================
-- MIGRATION 0004: NAV Cache
-- =============================================================
-- Ledger v4 — shared NAV cache table
-- Replaces the per-instance in-memory Map so that all serverless function
-- instances share one copy of the AMFI NAV data via PostgreSQL.

create table if not exists public.nav_cache (
  scheme_code text primary key,
  scheme_name text not null,
  nav         numeric(16,4) not null,
  nav_date    date not null,
  updated_at  timestamptz not null default now()
);

-- Allow any authenticated user to read NAV data (it's public financial data).
alter table public.nav_cache enable row level security;
create policy "anyone can read nav cache" on public.nav_cache
  for select using (true);

-- =============================================================
-- MIGRATION 0005: Performance Indexes
-- =============================================================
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

-- =============================================================
-- MIGRATION 0006: User Preferences
-- =============================================================
-- User preferences — currency, locale, display, and theme settings.
-- Created automatically on user signup; editable via /settings.

create table if not exists public.user_preferences (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  currency   text not null default 'INR',
  locale     text not null default 'en-IN',
  date_format text not null default 'DD/MM/YYYY',
  first_day_of_month smallint not null default 1 check (first_day_of_month between 1 and 28),
  page_size  smallint not null default 50 check (page_size in (20, 50, 100)),
  theme      text not null default 'system' check (theme in ('light', 'dark', 'system')),
  default_view text not null default 'month' check (default_view in ('month', 'year', 'all')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_preferences enable row level security;

drop policy if exists "own preferences" on public.user_preferences;
create policy "own preferences" on public.user_preferences
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Default preferences on user signup
create or replace function public.create_default_preferences()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.user_preferences (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;

drop trigger if exists trg_create_prefs on auth.users;
create trigger trg_create_prefs after insert on auth.users
  for each row execute function public.create_default_preferences();

-- =============================================================
-- MIGRATION 0007: Payment Methods
-- =============================================================
-- Payment methods — user-defined transaction method labels.
-- Seeds default methods for every existing and new user.

create table if not exists public.payment_methods (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name    text not null,
  icon    text not null default '💳',
  unique (user_id, name)
);

alter table public.payment_methods enable row level security;

drop policy if exists "own payment methods" on public.payment_methods;
create policy "own payment methods" on public.payment_methods
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Seed default methods for existing users
insert into public.payment_methods (user_id, name, icon)
select id, 'UPI', '📱' from auth.users
on conflict (user_id, name) do nothing;
insert into public.payment_methods (user_id, name, icon)
select id, 'Cash', '💵' from auth.users
on conflict (user_id, name) do nothing;
insert into public.payment_methods (user_id, name, icon)
select id, 'Card', '💳' from auth.users
on conflict (user_id, name) do nothing;
insert into public.payment_methods (user_id, name, icon)
select id, 'Net Banking', '🏦' from auth.users
on conflict (user_id, name) do nothing;

-- Auto-seed default methods for new users
create or replace function public.seed_default_payment_methods() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.payment_methods (user_id, name, icon) values
    (new.id, 'UPI', '📱'),
    (new.id, 'Cash', '💵'),
    (new.id, 'Card', '💳'),
    (new.id, 'Net Banking', '🏦')
  on conflict (user_id, name) do nothing;
  return new;
end $$;

drop trigger if exists trg_seed_payment_methods on auth.users;
create trigger trg_seed_payment_methods after insert on auth.users
  for each row execute function public.seed_default_payment_methods();

-- =============================================================
-- MIGRATION 0008: Category Groups
-- =============================================================
-- Category groups — user-defined groupings of categories for aggregate views.

create table if not exists public.category_groups (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name    text not null,
  categories text[] not null default '{}',
  color   text not null default '#7a7468',
  emoji   text not null default '📁',
  unique (user_id, name)
);

alter table public.category_groups enable row level security;

drop policy if exists "own category groups" on public.category_groups;
create policy "own category groups" on public.category_groups
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- =============================================================
-- MIGRATION 0009: Notification Preferences
-- =============================================================
-- Notification preferences — per-user opt-in flags and thresholds.
-- Each column has a default so existing rows get the new columns automatically.

alter table public.user_preferences
  add column if not exists email_digest boolean not null default false,
  add column if not exists weekly_summary boolean not null default false,
  add column if not exists low_balance_alert boolean not null default false,
  add column if not exists low_balance_threshold numeric(12,2) default 1000;

-- =============================================================
-- END OF ALL MIGRATIONS
-- =============================================================
