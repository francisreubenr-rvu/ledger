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
