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
