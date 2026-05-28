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

## Strategic Principles
1. **Import first** — The bank statement upload is the most important interaction. It must be the first thing a user sees and trivially easy.
2. **Savings rate is the hero number** — Not total spent. The % saved this month. That's what changes behavior.
3. **The investment nudge is personal** — Always show: "Your surplus = ₹X → SIP of ₹500/mo for 10yr = ₹1.15L"
4. **No card grid** — KPIs as a compact horizontal flow, not a 2×4 card grid
5. **Numbers in mono** — All rupee amounts in DM Mono. Precision reads as trustworthy.
6. **Categories reflect student life** — Zomato, metro pass, exam fees, textbooks, hostel, not "Dining" as a vague category

## Key Features
- Bank statement upload: CSV from HDFC/SBI/ICICI/Kotak/Axis/any
- Auto-categorization: keyword matching against Indian merchant names
- Import review: user corrects auto-assigned categories before committing
- Monthly flow summary: Income → Expenses → Saved (₹ + %)
- Investment nudge: dynamic SIP calculator based on actual surplus
- 50/30/20 breakdown: visual but compact
- Category breakdown: horizontal bars, not donut chart as primary
- Transaction stream: chronological, date-grouped, feels like a ledger page
- Settings: pre-seeded with ₹10,000 income, ₹6,200 fixed costs
