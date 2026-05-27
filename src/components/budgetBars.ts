import type { Transaction, Settings } from '../types';
import { CATEGORIES } from '../categories';
import { fmtINR, monthKey, todayStr } from '../formatters';
import { categoryTotals } from '../metrics';
import { toast } from './toast';

export function checkBudgetAlert(category: string, settings: Settings): void {
  // called after adding a new expense — recalculates from state
  // We import transactions lazily to avoid circular deps
  import('../state').then(({ transactions }) => {
    const budget = settings.budgets[category];
    if (!budget) return;
    const thisMo = monthKey(todayStr());
    const spent = categoryTotals(
      transactions.filter(t => t.type === 'expense' && monthKey(t.date) === thisMo)
    )[category] || 0;
    const pct = (spent / budget) * 100;
    if (pct >= 100) toast(`${category} is at ${pct.toFixed(0)}% of budget!`, '🚨');
    else if (pct >= 80) toast(`${category} is at ${pct.toFixed(0)}% of budget.`, '⚠️');
  });
}

export function renderBudgetBars(transactions: Transaction[], settings: Settings): string {
  const thisMo = monthKey(todayStr());
  const moExpenses = transactions.filter(t => t.type === 'expense' && monthKey(t.date) === thisMo);
  const totals = categoryTotals(moExpenses);

  const cats = Object.entries(settings.budgets).filter(([, b]) => b > 0);
  if (cats.length === 0) return '<div style="color:var(--muted);font-size:12px;padding:12px 0">Set budgets in ⚙ Settings to track spending limits.</div>';

  return cats.map(([cat, budget]) => {
    const spent = totals[cat] || 0;
    const pct = Math.min((spent / budget) * 100, 100);
    const overBudget = spent > budget;
    const nearBudget = pct >= 80 && !overBudget;
    const color = overBudget ? 'var(--red)' : nearBudget ? 'var(--amber)' : (CATEGORIES[cat]?.color || 'var(--accent)');
    const meta = CATEGORIES[cat];

    return `
      <div class="budget-row">
        <div class="budget-row-header">
          <span class="budget-cat">${meta?.emoji || '📌'} ${cat}</span>
          <span class="budget-amounts" style="color:${color}">₹${fmtINR(spent)} / ₹${fmtINR(budget)}</span>
        </div>
        <div class="progress-bar-wrap thick">
          <div class="progress-bar" style="width:${pct}%;background:${color}"></div>
        </div>
      </div>
    `;
  }).join('');
}
