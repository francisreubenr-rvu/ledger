<p align="center">
  <img src="docs/images/banner.webp" alt="Ledger, an honest money notebook. A sample page lists a stipend, a metro pass and textbooks. A move to savings is marked as not counted, and the page shows 74 percent of income saved." width="100%">
</p>

Ledger turns a bank statement into a page you can read. It sorts each payment, shows what you saved this month, and never counts moving your own money as earning or spending it.

## The one rule

**Every number is real.** If no income came in this month, Ledger says so instead of showing a made-up percentage. Moves between your own accounts stay visible, but they're left out of the sums.

## What it does

| | |
|---|---|
| **Import** | Reads CSV statements from HDFC, SBI, ICICI, Kotak, Axis and other banks. You check the rows before they're saved, and importing twice doesn't add them twice |
| **Sorting** | Recognises Indian shops and services by name. With a key, AI helps with the rest |
| **This month** | Savings rate, income, spending and transfers, next to last month |
| **Charts** | Where money went, a calendar of spending days, and how your savings rate moves |
| **Repeats** | Finds payments that come back every month |
| **Mutual funds** | Values your holdings with the public AMFI price feed |
| **Leave any time** | Export your data, or delete your account |

## Run it

You need Node.js 20 or newer and a [Supabase](https://supabase.com) project.

**1. Set up the database.** In Supabase, open the SQL Editor and run [`supabase/all_migrations.sql`](supabase/all_migrations.sql). Each person can only see their own rows.

**2. Start the app.**

```bash
git clone https://github.com/francisreubenr-rvu/ledger.git
cd ledger
npm install --legacy-peer-deps
cp .env.example .env.local     # fill in the Supabase values
npm run dev
```

Open `http://localhost:3000` and make an account. With no statement to hand, you can [load sample data](docs/sample-data.md) instead.

> [!TIP]
> If you're the only user, turn off **Confirm email** in Supabase under Authentication, Providers, Email. Sign-in is then instant.

| Command | What it does |
|---|---|
| `npm test` | Runs the tests |
| `npm run typecheck` | Checks the types |
| `npm run build` | Makes a production build |

AI sorting, sign-up protection and other extras are optional. [`.env.example`](.env.example) explains each key.

## Files

```text
app/          pages, server actions and API routes
components/   the ledger, charts and dialogs
lib/          sums, sorting, statement reading and exports
supabase/     the database
docs/         design, product notes and sample data
e2e/          a browser test
```

Made with Next.js 15, React 19, TypeScript, Tailwind CSS 4, Supabase and Chart.js. [docs/design.md](docs/design.md) explains the paperback look.
