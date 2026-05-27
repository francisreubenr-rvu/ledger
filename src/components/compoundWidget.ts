import type { Transaction, Settings } from '../types';
import { fmtINR, monthKey, todayStr } from '../formatters';
import { totalIncome, totalExpenses, compoundPreview } from '../metrics';

export function renderCompoundWidget(transactions: Transaction[], settings: Settings): void {
  const thisMo = monthKey(todayStr());
  const moTxs = transactions.filter(t => monthKey(t.date) === thisMo);
  const income = totalIncome(moTxs) || settings.monthlyIncome;
  const expenses = totalExpenses(moTxs);
  const surplus = Math.max(0, income - expenses);
  const fv10 = compoundPreview(surplus, 10, 0.12);
  const fv30 = compoundPreview(surplus, 30, 0.12);

  const el = document.getElementById('compoundStrip')!;
  if (surplus <= 0) {
    el.innerHTML = `
      <div>
        <div class="strip-label">Compounding Preview</div>
        <div class="strip-value" style="color:var(--muted)">No surplus this month</div>
      </div>
      <div class="strip-meta" style="font-size:11px;color:var(--muted)">Invest your surplus at 12% p.a. to watch it compound.</div>
    `;
    return;
  }

  el.innerHTML = `
    <div>
      <div class="strip-label">Monthly Surplus</div>
      <div class="strip-value">₹${fmtINR(surplus)}</div>
    </div>
    <div style="font-size:18px;color:var(--muted)">→</div>
    <div>
      <div class="strip-label">In 10 years @ 12% p.a.</div>
      <div class="strip-value" style="color:var(--teal)">₹${fmtINR(fv10)}</div>
    </div>
    <div style="font-size:18px;color:var(--muted)">·</div>
    <div>
      <div class="strip-label">In 30 years @ 12% p.a.</div>
      <div class="strip-value" style="color:var(--green)">₹${fmtINR(fv30)}</div>
    </div>
    <div class="strip-meta">Small decisions compound into wealth. — Buffett</div>
  `;
}
