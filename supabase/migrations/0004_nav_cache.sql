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
drop policy if exists "anyone can read nav cache" on public.nav_cache;
create policy "anyone can read nav cache" on public.nav_cache
  for select using (true);
