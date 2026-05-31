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
