# DESIGN.md — Ledger

## Scene
A student writing in a personal ledger at a desk by daylight: a warm paperback notebook open on graph paper, a teal fountain pen in hand. This scene forces a **light**, warm, tactile, paper aesthetic, not a screen-glow dark dashboard. The app should feel like a private notebook that happens to be on screen.

## Color Strategy: Committed (Aged Paperback)
Warm ecru paper carries the surface; walnut ink carries the text; one teal fountain-pen accent carries the identity. A faint amber→rose→teal colour grade washes across the landing as flowing ink. Not finance-navy, not crypto-neon, not pastel.

## Palette (OKLCH)
```css
/* Desk + paper */
--desk:        oklch(93.5% 0.019 80);   /* writing desk / page gutter */
--surface:     oklch(96.8% 0.013 86);   /* a sheet of paper (panels) */
--surface2:    oklch(99.2% 0.006 88);   /* brighter sheet: inputs, raised */
--surface3:    oklch(91.5% 0.022 78);   /* pressed / active tone */
/* Ink */
--ink:         oklch(28% 0.015 56);     /* walnut-ink text */
--text2:       oklch(41% 0.014 58);
--muted:       oklch(50% 0.013 62);
--muted2:      oklch(63% 0.011 66);
/* Accent — teal fountain-pen ink */
--accent:      oklch(50% 0.10 196);
--accent-ink:  oklch(43% 0.105 200);    /* darker, for accent text on paper */
/* Semantic */
--green:       oklch(50% 0.125 150);    /* savings / income */
--red:         oklch(52% 0.165 28);     /* deficit (terracotta) */
--amber:       oklch(62% 0.13 68);      /* near-budget warning */
/* Lines + texture */
--border:      oklch(42% 0.02 68 / 0.22);
--grid:        oklch(48% 0.02 80 / 0.075);  /* graph-paper rule */
--margin-red:  oklch(58% 0.16 27 / 0.40);   /* ledger margin rule */
/* Colour-grade wash (landing swirls) */
--wash-amber:  oklch(86% 0.10 78);
--wash-rose:   oklch(84% 0.08 22);
--wash-teal:   oklch(85% 0.06 196);
```
Legacy token names (`--bg`, `--text`, `--surface*`, `--accent-dim`, `--green-dim`, `--red-dim`, `--border2`) are kept as aliases mapped to the light values so component-level inline styles stay valid.

## Typography
- **Brand / section headers / hero number / modal titles**: `Fraunces` 400/500/600, often italic. A bookish, optically-sized serif: gives the physical paperback quality.
- **All amounts / numbers / dates**: `DM Mono` 400/500. Typewriter-ledger precision, tabular.
- **UI labels / body / buttons**: `Hanken Grotesk` 400/500/600/700. Clean, characterful, not Inter/Roboto.
- **Load via `<link>` in index.html** (not @import): Fraunces (ital,opsz,wght), Hanken Grotesk, DM Mono, `display=swap`.

## Layout
- **Graph-paper desk**: the page background is the warm desk colour with a faint 26px square grid. Panels are opaque paper sheets that sit on the grid with a soft warm lift shadow.
- **Cover hero (viewed month)**: oversized Fraunces-italic savings rate ("the hero number"), or the honest net amount when there's no income, then a key/value metrics strip: Income · Spent · Net · Transfers. No 2×4 KPI card grid. Everything reflects the month navigated to, not "today".
- **Ledger sheet**: ruled rows with a red exercise-book margin rule drawn into the sheet (a background gradient line; content is padded clear of it). Date-grouped, all transactions. Type filter: All · Spending · Income · Transfers. Transfers render with a neutral dashed badge and no +/− sign.
- **Body**: ~65/35 split. Left = ledger. Right = insights (category breakdown for the month, savings-rate trend, income vs spending).
- **Import zone**: prominent dashed "paste your statement here" box when empty; collapses to a small paper bar with an Import CSV button when data exists.
- **Honest-ledger rule**: no fabricated numbers (no settings-seeded income, no 100%-on-empty), no speculative features (SIP projection, 50/30/20, CSP buckets, budgets, goals all removed), no decorative labels, no settings screen.

## Motion — "Living margins"
- A fixed `.paper-field` layer behind the app holds the flowy swirly landing motion: three blurred colour-grade blobs (amber/rose/teal) that **bloom once** on load (scale+opacity) then **drift** slowly and infinitely (transform only), plus thin ink swirl SVG strokes that **draw on** once via `stroke-dashoffset`.
- Interface micro-interactions: `0.18–0.3s` on `cubic-bezier(0.22, 1, 0.36, 1)` (ease-out-quint). Page-load stagger on panels and transaction rows.
- **Only `transform`/`opacity` are animated** for the ambient motion. `prefers-reduced-motion` settles the swirls to a calm static grade and disables drift/draw.

## Elevation
- Paper sheets get a subtle warm lift: `0 1px 0 oklch(100% 0 0 / 0.55) inset, 0 20px 42px -30px oklch(42% 0.03 60 / 0.5)`.
- Modals/drawers get a deeper shadow and an ink-tinted, lightly-blurred scrim (not pure black).

## Anti-patterns (enforced)
- No gradient text (`background-clip: text`).
- No glassmorphism as decoration (sticky-header / scrim blur for legibility only).
- No equal-size 2×4 / 4×2 KPI card grid.
- No `border-left`/`border-right` colour accent stripes on cards (the ledger margin rule is paper texture drawn into the sheet background, not a card accent border).
- No emoji as UI control icons: system marks (close, toasts, nav) are inline SVG. Category emoji are kept as content labels because they aid scanning.
- No hero-metric template (big-number + gradient accent SaaS cliché): the hero number is a typeset Fraunces figure on plain paper.
