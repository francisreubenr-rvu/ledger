# Data Archiving Strategy

## Transaction Growth Projections

| User type     | Monthly txns | Annual txns | 5-year total |
|---------------|-------------|-------------|--------------|
| Typical       | ~40         | ~500        | ~2,500       |
| Power user    | ~400        | ~5,000      | ~25,000      |
| Small family  | ~150        | ~1,800      | ~9,000       |

A single-transaction row in PostgreSQL is roughly 200-400 bytes with indexes. Even a power user's 25,000 rows consume less than 10 MB -- negligible on modern hardware.

## When to Consider Table Partitioning

Partitioning by year is a sensible scaling strategy for PostgreSQL once a single user surpasses approximately 100,000 rows, or when the `transactions` table across all users exceeds 10 million rows.

### How to Set Up Partitioning

If you are using the Supabase-hosted PostgreSQL and the table grows large enough to warrant partitioning, convert the existing table to a partitioned one using the following approach:

```sql
-- Rename the existing table
alter table public.transactions rename to transactions_old;

-- Create a partitioned table
create table public.transactions (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null,
  amount numeric(12,2) not null,
  date date not null,
  description text not null,
  category text not null,
  method text not null,
  note text,
  source text not null default 'manual',
  dedup_key text,
  created_at timestamptz not null default now(),
  primary key (id, date)  -- date must be part of PK for partitioning
) partition by range (date);

-- Create yearly partitions
create table transactions_2025 partition of transactions
  for values from ('2025-01-01') to ('2026-01-01');

create table transactions_2026 partition of transactions
  for values from ('2026-01-01') to ('2027-01-01');

-- Add a default partition for future dates not yet covered
create table transactions_future partition of transactions
  for values from ('2027-01-01') to ('9999-12-31');

-- Migrate old data (adjust the date range as needed)
insert into transactions (id, user_id, type, amount, date, description, category, method, note, source, dedup_key, created_at)
select id, user_id, type, amount, date, description, category, method, note, source, dedup_key, created_at
from transactions_old;

-- Create indexes on the partitioned table
create index idx_transactions_user_date on transactions (user_id, date);
create index idx_transactions_user_dedup on transactions (user_id, dedup_key);

-- Drop the old table after verifying data integrity
-- drop table public.transactions_old;
```

### Important Caveats

- **Primary key changes:** Partitioning by `date` requires `date` to be part of the primary key. The current PK is just `id`, so the migration must recreate the PK as `(id, date)`.
- **Foreign keys:** Tables referencing `transactions(id)` will still work because `id` remains unique within the partition set (each partition inherits the PK constraint), but FKs referencing the partitioned table must include the partition key.
- **Downtime:** The migration above requires a write lock. On Supabase this means scheduling a maintenance window.
- **Current status:** Not needed yet. This is documentation for the future.

## Backup and Recovery

- **Supabase Pro:** Includes 7-day point-in-time recovery (PITR). Backups are automated.
- **Supabase Team/Enterprise:** Longer PITR windows available (14-30 days).
- **Manual backup:** The `supabase` CLI can export the full database:
  ```bash
  supabase db dump -f backup_$(date +%Y%m%d).sql
  ```

## Data Retention Recommendations

Keep all transactions. Rationale:

1. **Storage is cheap.** Even 10 years of power-user transactions fit comfortably in the free Supabase tier's 500 MB database allowance.
2. **Personal finance data is small.** Unlike logs or analytics, transaction records are sparse and human-scale.
3. **Historical value.** Year-over-year comparisons, long-term savings rate trends, and tax audit support all benefit from full historical data.
4. **No privacy regulation conflict.** As a personal finance tool, GDPR right-to-erasure can be handled at the user level (the existing `deleteAccount` action) rather than through automatic purges.

If a user ever needs to reduce their data footprint, the existing "delete account" flow handles it.

## Summary

| Factor               | Recommendation                            |
|----------------------|-------------------------------------------|
| Partitioning         | Not needed yet; revisit at 100K rows/user |
| Backup               | Supabase Pro 7-day PITR is sufficient     |
| Retention            | Keep all transactions indefinitely        |
| Archive old data     | No action needed; data is small           |
