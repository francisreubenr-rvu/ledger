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
