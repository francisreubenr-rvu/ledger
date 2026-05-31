# Seed Data Removal — Record

**Date:** 2026-05-31

## What was done

1. **Deleted** `imports/statement_all_2025-12_2026-04.json` — a 4301-line file containing 430 real financial transactions (statement data for a real person from Dec 2025 through Apr 2026). This file was imported statically by `app/actions.ts` line 6.

2. **Created** `scripts/generate-seed.ts` — a synthetic seed generator that produces ~150 clearly fake transactions (all merchant names prefixed `[DEMO]`) with:
   - Dates spanning the last 6 months from `Date.now()`
   - Realistic Indian merchant names (Swiggy, Zomato, Amazon, Uber, etc.) all with `[DEMO]` prefix
   - Realistic amounts per category (food ₹10-500, rent ₹5000-8000, stipend ₹6000-8000, etc.)
   - Mix of expense (~95), income (~26), and transfer (~24) types
   - The 18 default categories from `lib/categories.ts`
   - Unique `seed_` prefixed IDs used as `dedup_key` for idempotent import
   - `source: 'seed'` field in the upsert payload

3. **Updated** `app/actions.ts`:
   - Import changed from `@/imports/statement_all_2025-12_2026-04.json` to `@/scripts/generate-seed`
   - `source` in `migrateSeed()` changed from `'import'` to `'seed'`

4. **Updated** `tsconfig.json` — removed `"scripts"` from the `exclude` list so the TypeScript language server resolves imports from `scripts/`.

## Git history note

The original file `imports/statement_all_2025-12_2026-04.json` contained real personally-identifiable transaction data (names, UPI references, bank account details). Even though the file is deleted, the data persists in git history.

**Action required:** To fully scrub the real data from version control, run:

```bash
# WARNING: This rewrites git history. Do not do this if others have based work on this branch.
git filter-branch --force --index-filter \
  "git rm --cached --ignore-unmatch 'imports/statement_all_2025-12_2026-04.json'" \
  --prune-empty --tag-name-filter cat -- --all
```

Or use `git-filter-repo` for a cleaner approach:

```bash
pip install git-filter-repo
git filter-repo --path imports/statement_all_2025-12_2026-04.json --invert-paths
```

After rewriting history, force-push to all remotes. All collaborators must re-clone.
