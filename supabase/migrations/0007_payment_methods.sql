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
