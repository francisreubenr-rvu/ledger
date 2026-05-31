-- Notification preferences — per-user opt-in flags and thresholds.
-- Each column has a default so existing rows get the new columns automatically.

alter table public.user_preferences
  add column if not exists email_digest boolean not null default false,
  add column if not exists weekly_summary boolean not null default false,
  add column if not exists low_balance_alert boolean not null default false,
  add column if not exists low_balance_threshold numeric(12,2) default 1000;
