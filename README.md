# Ledger

A personal finance ledger. Every number is real: income, expense, and own-account **transfers** are tracked separately, and transfers are never counted as income or spending. Warm "paperback notebook" UI.

## Stack
- **Next.js 15** (App Router, React 19, TypeScript)
- **Tailwind CSS v4** + hand-built components, paperback OKLCH design tokens
- **Supabase** — Postgres, Auth, Row-Level Security
- **Chart.js** (via react-chartjs-2) · **PapaParse** (CSV import)
- Deploy target: **Vercel**

## Setup

### 1. Install
```bash
npm install
```

### 2. Environment
Copy `.env.example` to `.env.local` and fill in your Supabase project values
(Project Settings → API):
```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
```
Optional integration keys (Phase 4/5) can be left blank.

### 3. Database
In the Supabase dashboard → **SQL Editor**, run the migration:
```
supabase/migrations/0001_init.sql
```
This creates `transactions` + `categories`, enables RLS (every row scoped to its
owner), and auto-seeds default categories for each new user.

### 4. Auth (single-user convenience)
For a private single-user app, Supabase → **Authentication → Providers → Email**:
turn **Confirm email** off so sign-in is instant. (Leave it on if you prefer
email confirmation.)

### 5. Run
```bash
npm run dev      # http://localhost:3000
```
Create your account on `/login`, then use the **Import statement** banner to load
the segregated Dec 2025 – Apr 2026 transactions (idempotent — safe to re-run).

## Scripts
| command | purpose |
|---|---|
| `npm run dev` | dev server (port 3000) |
| `npm run build` | production build |
| `npm run start` | serve the production build |
| `npm run typecheck` | `tsc --noEmit` |

## Architecture
```
app/            routes: / (gate) · /login · /ledger · actions.ts (server actions)
components/     ledger/ (app, dialog, charts) · paper-field.tsx
lib/            supabase/{client,server,middleware} · metrics · format · categories · queries
supabase/       migrations/0001_init.sql
types/          index.ts · database.ts
imports/        statement_all_2025-12_2026-04.json  (segregated seed)
```
The previous vanilla-TS/Vite version is preserved at git tag `v3-vanilla`.

## Roadmap (opt-in, each independent)
- **AI auto-categorization** — OpenRouter or Gemini (server-side key); keyword fallback when absent.
- **Mutual-fund NAV** — free AMFI feed, real return tracking on manual holdings.
- **Zerodha Kite** — live holdings/value (paid ₹500/mo, daily token; off by default).
