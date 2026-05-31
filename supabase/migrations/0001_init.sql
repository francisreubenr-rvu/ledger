-- Ledger v4 — schema + Row-Level Security (single/multi-user safe)
-- Run this in Supabase → SQL Editor → New query → Run.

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
