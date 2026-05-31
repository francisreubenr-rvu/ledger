# PRODUCT.md — Ledger

## Product Purpose
A personal finance ledger for a college student in India with a ₹10,000/month stipend. The app tracks expenses, income, and savings — and specifically helps the user understand how to start investing even on a tight budget. The defining feature is bank statement import (CSV/Excel from HDFC, SBI, ICICI, etc.) that auto-categorizes Indian transactions by keyword matching, so the user never has to type in every Zomato order.

## Register
product

## Users
**Primary user**: Francis Reuben R — a 20-something CS student in India. Receives ₹10,000/month. Fixed costs: metro ₹3,200/mo, bus ₹1,000/mo, Claude subscription ₹2,000/mo — leaving ₹3,800/month for food, books, entertainment, and potential investment. Opens the app on a laptop, sometimes phone, most often late evening in a hostel room or café.

**What they want**:
1. Drop in their bank CSV and have it all appear, categorized
2. Know instantly: did I save anything this month?
3. Know: can I start a SIP? How much? What does that become?
4. Track without manual entry overhead

## Tone
Personal, honest, a little urgent. Like a smart older friend who says "₹500/month for 10 years is ₹1.15 lakh — just do it." Not a corporate banking dashboard. Not a startup landing page. A private notebook that happens to be on screen.

## Anti-references
- Corporate fintech (navy + gold, data-heavy dashboards)
- Crypto apps (neon on black, excessive animation)
- SaaS dashboards (metric cards, identical grid)
- "Budgeting apps for Gen Z" (pastel + emoji-heavy)
- Trading platforms (red/green tick tape aesthetic)

## Strategic Principles (honest-ledger rework)
1. **Every number is real** — No figure is assumed, seeded, or carried over from settings. Income is only money actually received; if a month has no income, income is ₹0 and the savings rate is "—", never a fabricated 100%.
2. **No false features** — Nothing speculative or decorative. No SIP/compound projections, no aspirational target frameworks (50/30/20, conscious-spending buckets), no name-drops. Every control does something.
3. **Show everything, count honestly** — All transactions are displayed, including own-account moves, which carry a third type **Transfer**: visible in the ledger but excluded from Income, Expense, and Savings math (moving your own money is neither).
4. **The viewed month drives everything** — The hero summary, category breakdown, and the table all reflect the same month you've navigated to.
5. **Savings rate is the hero number** — (income − expense) ÷ income for the viewed month, shown only when there's real income; otherwise the honest net amount.
6. **No card grid** — KPIs as a compact horizontal flow (Income · Spent · Net · Transfers), not a 2×4 card grid.
7. **Numbers in mono** — All rupee amounts in DM Mono. Precision reads as trustworthy.
8. **Categories reflect student life** — Zomato, metro pass, textbooks, hostel, not "Dining" as a vague category.

## Key Features
- Bank statement upload: CSV from HDFC/SBI/ICICI/Kotak/Axis/any, with import review
- Auto-categorization: keyword matching against Indian merchant names
- Transaction types: **income · expense · transfer** (transfers excluded from money math)
- Per-viewed-month summary: Income · Spent · Net (+ Transfers shown but not counted), and savings rate when income exists
- Category breakdown: horizontal bars, share of the viewed month's spending
- Monthly trend: savings rate month-by-month, and income vs spending
- Transaction stream: chronological, date-grouped, all entries, feels like a ledger page
- Export all transactions to CSV
- No settings: there is nothing to configure because nothing is assumed
