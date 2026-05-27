import type { Transaction, Settings } from '../types';
import { fmtINR, fmtPct, monthKey, todayStr } from '../formatters';
import {
  totalExpenses, totalIncome, netCashFlow,
  savingsRate as calcSavingsRate, split5030, cspSplit, categoryTotals,
} from '../metrics';

const CARD_ACCENTS = [
  'linear-gradient(90deg,var(--accent),transparent)',
  'linear-gradient(90deg,var(--green),transparent)',
  'linear-gradient(90deg,var(--teal),transparent)',
  'linear-gradient(90deg,var(--amber),transparent)',
  'linear-gradient(90deg,#ec4899,transparent)',
  'linear-gradient(90deg,var(--accent2),transparent)',
  'linear-gradient(90deg,#a855f7,transparent)',
  'linear-gradient(90deg,var(--green),transparent)',
];

function card(idx: number, label: string, valueHtml: string, sub: string, subClass = '', tip = ''): string {
  const tipAttr = tip ? ` data-tip="${tip}"` : '';
  return `
    <div class="kpi-card" style="--accent-bar:1">
      <style>.kpi-card:nth-child(${idx+1})::before{background:${CARD_ACCENTS[idx]}}</style>
      <div class="kpi-label">
        <span class="advisor-tip"${tipAttr}>${label}${tip ? ' <span style="font-size:9px;opacity:0.5">ⓘ</span>' : ''}</span>
      </div>
      <div class="kpi-value">${valueHtml}</div>
      <div class="kpi-sub ${subClass}">${sub}</div>
    </div>
  `;
}

export function renderKPIs(transactions: Transaction[], settings: Settings): void {
  const thisMo = monthKey(todayStr());
  const moTxs = transactions.filter(t => monthKey(t.date) === thisMo);

  // All-time
  const allExpenses = totalExpenses(transactions);
  const txCount = transactions.filter(t => t.type === 'expense').length;
  const avg = txCount > 0 ? allExpenses / txCount : 0;

  // This month
  const moIncome = totalIncome(moTxs) || settings.monthlyIncome;
  const moExpenses = totalExpenses(moTxs);
  const moCF = netCashFlow(moTxs);

  // Savings rate (this month)
  const svRate = calcSavingsRate(moTxs, settings);

  // Top category
  const catMap = categoryTotals(transactions.filter(t => t.type === 'expense'));
  const topCats = Object.entries(catMap).sort((a, b) => b[1] - a[1]);

  // 50/30/20 (this month)
  const split = split5030(moTxs, settings);
  const splitTotal = split.total || 1;

  // CSP (this month)
  const csp = cspSplit(moTxs, settings);

  const svRateClass = svRate >= settings.savingsGoal ? 'green' : svRate >= settings.savingsGoal * 0.7 ? 'amber' : 'red';
  const cfClass = moCF >= 0 ? 'green' : 'red';

  const needsPct  = (split.needs   / splitTotal * 100);
  const wantsPct  = (split.wants   / splitTotal * 100);
  const savingsPct = (split.savings / splitTotal * 100);

  const html = `
    ${card(0, 'Total Spent (All Time)',
      `<span class="currency">₹</span>${fmtINR(allExpenses)}`,
      `${txCount} transaction${txCount !== 1 ? 's' : ''}`, '',
      'Track every rupee — Warren Buffett'
    )}

    ${card(1, 'Savings Rate',
      `<span style="font-size:28px;font-weight:800;color:var(--${svRateClass})">${fmtPct(svRate)}</span>`,
      `Target: ${settings.savingsGoal}% · Pay yourself first`,
      svRateClass,
      'George Clason: Save 10% minimum. Morgan Housel: Your savings rate is more important than your investment returns.'
    )}

    ${card(2, 'Net Cash Flow (This Month)',
      `<span class="currency" style="color:var(--${cfClass})">₹</span><span style="color:var(--${cfClass})">${fmtINR(Math.abs(moCF))}</span>`,
      moCF >= 0 ? `↑ Surplus · Income ₹${fmtINR(moIncome)}` : `↓ Deficit · Expenses ₹${fmtINR(moExpenses)}`,
      cfClass,
      'Robert Kiyosaki: Track cash flow, not just expenses. Income – Expenses = Financial Health.'
    )}

    ${card(3, 'This Month Spent',
      `<span class="currency">₹</span>${fmtINR(moExpenses)}`,
      moTxs.filter(t => t.type === 'expense').length > 0
        ? `${moTxs.filter(t => t.type === 'expense').length} entries · avg ₹${fmtINR(avg)}`
        : 'No entries yet',
      ''
    )}

    ${card(4, '50 / 30 / 20 Status',
      `<div class="split-bars">
        <div class="split-row">
          <span class="split-label">Needs</span>
          <div class="split-bar-wrap"><div class="split-bar" style="width:${Math.min(needsPct,100)}%;background:#6366f1"></div></div>
          <span class="split-pct" style="color:${needsPct<=55?'var(--green)':'var(--red)'}">${needsPct.toFixed(0)}%</span>
        </div>
        <div class="split-row">
          <span class="split-label">Wants</span>
          <div class="split-bar-wrap"><div class="split-bar" style="width:${Math.min(wantsPct,100)}%;background:#ec4899"></div></div>
          <span class="split-pct" style="color:${wantsPct<=35?'var(--green)':'var(--red)'}">${wantsPct.toFixed(0)}%</span>
        </div>
        <div class="split-row">
          <span class="split-label">Savings</span>
          <div class="split-bar-wrap"><div class="split-bar" style="width:${Math.min(savingsPct,100)}%;background:#10b981"></div></div>
          <span class="split-pct" style="color:${savingsPct>=15?'var(--green)':'var(--amber)'}">${savingsPct.toFixed(0)}%</span>
        </div>
      </div>`,
      'Target: 50% Needs · 30% Wants · 20% Savings', '',
      'Elizabeth Warren: The 50/30/20 rule is the simplest framework for a balanced financial life.'
    )}

    ${card(5, 'Largest Category',
      topCats.length > 0
        ? `<span style="font-size:16px;padding-top:2px">${topCats[0][0]}</span>`
        : '—',
      topCats.length > 0 ? `₹${fmtINR(topCats[0][1])} · ${((topCats[0][1] / allExpenses) * 100).toFixed(1)}% of total` : 'No data'
    )}

    ${card(6, 'Conscious Spend Plan',
      `<div class="csp-grid">
        <div class="csp-bucket">
          <div class="csp-bucket-name">Fixed</div>
          <div class="csp-bucket-val" style="color:var(--accent)">₹${fmtINR(csp.fixed)}</div>
          <div class="csp-bucket-target">target ${settings.cspTargets.fixedCosts}%</div>
        </div>
        <div class="csp-bucket">
          <div class="csp-bucket-name">Investments</div>
          <div class="csp-bucket-val" style="color:var(--teal)">₹${fmtINR(csp.investment)}</div>
          <div class="csp-bucket-target">target ${settings.cspTargets.investments}%</div>
        </div>
        <div class="csp-bucket">
          <div class="csp-bucket-name">Savings</div>
          <div class="csp-bucket-val" style="color:var(--green)">₹${fmtINR(csp.savings)}</div>
          <div class="csp-bucket-target">target ${settings.cspTargets.savings}%</div>
        </div>
        <div class="csp-bucket">
          <div class="csp-bucket-name">Guilt-Free</div>
          <div class="csp-bucket-val" style="color:var(--pink)">₹${fmtINR(csp.guiltFree)}</div>
          <div class="csp-bucket-target">target ${settings.cspTargets.guiltFree}%</div>
        </div>
      </div>`,
      'Ramit Sethi: Give every rupee a job in one of four buckets.', '',
      'Ramit Sethi: Conscious Spending Plan — fixed costs, investments, savings, guilt-free spending.'
    )}

    ${card(7, 'Avg. Per Transaction',
      `<span class="currency">₹</span>${fmtINR(avg)}`,
      txCount > 0 ? `across ${txCount} entries` : '—'
    )}
  `;

  document.getElementById('kpiGrid')!.innerHTML = html;
}
