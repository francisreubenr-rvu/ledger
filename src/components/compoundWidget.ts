import type { Transaction, Settings } from '../types';
import { fmtINR, monthKey, todayStr } from '../formatters';
import { totalIncome, totalExpenses, compoundPreview } from '../metrics';

export function renderCompoundWidget(transactions: Transaction[], settings: Settings): void {
  const thisMo   = monthKey(todayStr());
  const moTxs    = transactions.filter(t => monthKey(t.date) === thisMo);
  const income    = totalIncome(moTxs) || settings.monthlyIncome;
  const expenses  = totalExpenses(moTxs);
  const surplus   = Math.max(0, income - expenses);

  const el = document.getElementById('nudgePanel')!;
  if (!el) return;

  if (surplus <= 0 && income <= 0) {
    el.innerHTML = `
      <div class="nudge-label">Set your monthly income in settings to see your investment potential.</div>
    `;
    return;
  }

  if (surplus <= 0) {
    el.innerHTML = `
      <div class="nudge-surplus" style="color:var(--red)">₹0</div>
      <div class="nudge-label">No surplus this month. Fixed costs eating ${((expenses/income)*100).toFixed(0)}% of income.</div>
    `;
    return;
  }

  // SIP options based on surplus
  const sip500  = compoundPreview(500, 10, 0.12);
  const sip1k   = compoundPreview(1000, 10, 0.12);
  const sipMax  = compoundPreview(Math.floor(surplus * 0.5), 10, 0.12);
  const suggested = Math.min(Math.floor(surplus * 0.4 / 500) * 500, 2000);
  const suggestedFv = compoundPreview(suggested, 10, 0.12);

  el.innerHTML = `
    <div class="nudge-surplus">₹${fmtINR(surplus)}</div>
    <div class="nudge-label">surplus this month</div>

    <div class="nudge-arrow">↓ invest a slice</div>

    ${suggested >= 500 ? `
    <div class="nudge-sip-row">
      <span class="nudge-sip-amount">₹${fmtINR(suggested)}/mo</span>
      <span class="nudge-sip-meta">SIP → <strong style="color:var(--green)">₹${fmtINR(suggestedFv)}</strong> in 10yr</span>
    </div>
    ` : `
    <div class="nudge-sip-row">
      <span class="nudge-sip-amount">₹500/mo</span>
      <span class="nudge-sip-meta">SIP → <strong style="color:var(--green)">₹${fmtINR(sip500)}</strong> in 10yr</span>
    </div>
    `}

    <div style="font-size:11px;color:var(--muted);margin-top:6px;display:flex;flex-direction:column;gap:4px">
      <div style="display:flex;justify-content:space-between">
        <span style="font-family:var(--f-mono)">₹500/mo →</span>
        <span style="color:var(--green);font-family:var(--f-mono)">₹${fmtINR(sip500)}</span>
      </div>
      <div style="display:flex;justify-content:space-between">
        <span style="font-family:var(--f-mono)">₹1,000/mo →</span>
        <span style="color:var(--green);font-family:var(--f-mono)">₹${fmtINR(sip1k)}</span>
      </div>
      <div style="display:flex;justify-content:space-between;border-top:1px solid var(--border2);padding-top:4px;margin-top:2px">
        <span style="font-family:var(--f-mono)">50% surplus →</span>
        <span style="color:var(--green);font-family:var(--f-mono)">₹${fmtINR(sipMax)}</span>
      </div>
    </div>

    <div class="nudge-footer">@ 12% p.a. via Nifty 50 index fund SIP · 10 years</div>
  `;
}
