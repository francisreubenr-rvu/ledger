# Sample data

`scripts/generate-seed.ts` makes up about 150 transactions so you can try the app without a bank statement. In the app, the **Load my statement** button on an empty ledger loads it.

- Every merchant name starts with `[DEMO]`.
- Dates cover the last six months, counted from today.
- It mixes spending, income and transfers, and uses the 18 default categories from `lib/categories.ts`.
- Each row has a fixed-format `seed_` id, which is how the import avoids adding the same row twice.
- Rows are saved with `source: 'seed'`, so you can tell them from your own.

It replaced a real statement on 31 May 2026. That file is not in this repository or its history.
