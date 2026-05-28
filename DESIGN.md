# DESIGN.md — Ledger

## Scene
A student checking finances late evening in a hostel room — one lamp, warm light, laptop screen. This scene forces a dark, warm (not cold blue), intimate aesthetic.

## Color Strategy: Committed
One warm amber accent carries the identity. Not finance-blue, not crypto-green. Amber = the glow of a lamp, the ink of a fountain pen, the color of notes written by hand.

## Palette (OKLCH)
```css
--bg:          oklch(12% 0.010 52);       /* very dark warm black */
--surface:     oklch(17% 0.012 50);       /* dark warm card */
--surface2:    oklch(21% 0.012 50);       /* slightly lighter */
--surface3:    oklch(26% 0.010 52);       /* hover / active */
--text:        oklch(91% 0.008 82);       /* warm cream */
--muted:       oklch(54% 0.010 65);       /* warm gray */
--accent:      oklch(75% 0.14  75);       /* amber gold */
--accent-dim:  oklch(75% 0.14  75 / 0.14);
--green:       oklch(66% 0.14 145);       /* leaf green — savings/income */
--green-dim:   oklch(66% 0.14 145 / 0.12);
--red:         oklch(62% 0.16  22);       /* warm red — deficit */
--red-dim:     oklch(62% 0.16  22 / 0.12);
--border:      oklch(25% 0.010 52 / 0.55);
--border2:     oklch(32% 0.008 55 / 0.30);
```

## Typography
- **Brand / Section headers**: `Cormorant Garamond` 400/600 — gives a physical ledger book quality; elegant, slightly vintage, completely unexpected in a student finance app
- **All amounts / numbers / dates**: `DM Mono` 400/500 — tabular, precise, readable
- **UI labels / body / buttons**: `Outfit` 400/500/600 — contemporary, approachable, clean
- **Import**: `@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=DM+Mono:wght@400;500&family=Outfit:wght@400;500;600&display=swap');`

## Layout
- No 2×4 KPI card grid. Instead: a compact horizontal "flow bar" at the top: Income | → | Expenses | → | Saved
- Body: 65/35 column split. Left = transaction stream (feels like a ledger page). Right = category breakdown + investment nudge.
- Bank import zone: full-width dashed border at the top, prominent when empty, collapses to a small button when data exists.

## Motion
- `transition: 0.18s ease-out` for micro-interactions
- Page-load stagger on transaction rows: `animation-delay: calc(var(--i) * 30ms)`
- Import zone: gentle pulse animation when hovering with a file

## Elevation
- No box-shadow on most surfaces — borders do the work
- Only modals get a shadow: `0 24px 48px oklch(0% 0 0 / 0.6)`

## Anti-patterns (enforced)
- No gradient text
- No glassmorphism
- No card grid (no equal-size 2×4 or 4×2 layout)
- No side-stripe borders
- No emoji as icons — SVG only (Lucide icons via CDN or inline SVG)
- No hero-metric template
