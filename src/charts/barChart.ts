import { Chart } from 'chart.js/auto';
import type { Transaction, Settings } from '../types';
import { fmtINR } from '../formatters';
import { monthlySummaries } from '../metrics';
import { CATEGORIES } from '../categories';
import { categoryTotals } from '../metrics';
import { monthKey, todayStr } from '../formatters';

let instance: Chart | null = null;

/** Renders the savings rate trend line chart (replaces grouped bar as primary) */
export function renderBarChart(transactions: Transaction[], settings: Settings): void {
  const summaries = monthlySummaries(transactions, settings);
  const last8 = summaries.slice(-8);

  const ctx = (document.getElementById('barChart') as HTMLCanvasElement)?.getContext('2d');
  if (!ctx) return;
  if (instance) instance.destroy();
  if (last8.length === 0) { instance = null; return; }

  const labels = last8.map(s => {
    const [y, m] = s.key.split('-');
    return new Date(+y, +m - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
  });
  const rates = last8.map(s => +s.savingsRate.toFixed(1));
  const target = settings.savingsGoal;

  instance = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Savings %',
          data: rates,
          borderColor: 'oklch(75% 0.14 75)',
          backgroundColor: 'oklch(75% 0.14 75 / 0.07)',
          borderWidth: 2,
          pointBackgroundColor: 'oklch(75% 0.14 75)',
          pointRadius: 3,
          tension: 0.35,
          fill: true,
        },
        {
          label: `Target ${target}%`,
          data: Array(last8.length).fill(target),
          borderColor: 'oklch(66% 0.14 145 / 0.5)',
          borderDash: [4, 4],
          borderWidth: 1.5,
          pointRadius: 0,
          fill: false,
        },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true, position: 'bottom',
          labels: { color: 'oklch(54% 0.010 65)', font: { family: 'DM Mono', size: 10 }, boxWidth: 10, padding: 12 },
        },
        tooltip: {
          backgroundColor: 'oklch(17% 0.012 50)',
          borderColor: 'oklch(25% 0.010 52 / 0.55)',
          borderWidth: 1, titleColor: 'oklch(91% 0.008 82)', bodyColor: 'oklch(91% 0.008 82)',
          callbacks: { label: ctx => ` ${ctx.raw}%` },
        },
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: 'oklch(54% 0.010 65)', font: { family: 'DM Mono', size: 9 } } },
        y: {
          grid: { color: 'oklch(25% 0.010 52 / 0.35)' },
          ticks: { color: 'oklch(54% 0.010 65)', font: { family: 'DM Mono', size: 9 }, callback: v => v + '%' },
          min: 0,
        },
      },
    },
  });
}

let catInstance: Chart | null = null;

/** Renders the income vs expense bar chart */
export function renderIncomeExpenseBar(transactions: Transaction[], settings: Settings): void {
  const summaries = monthlySummaries(transactions, settings);
  const last6 = summaries.slice(-6);

  const ctx = (document.getElementById('incomeExpChart') as HTMLCanvasElement)?.getContext('2d');
  if (!ctx) return;
  if (catInstance) catInstance.destroy();
  if (last6.length === 0) { catInstance = null; return; }

  const labels = last6.map(s => {
    const [y, m] = s.key.split('-');
    return new Date(+y, +m - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
  });

  catInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Income',
          data: last6.map(s => s.income),
          backgroundColor: 'oklch(66% 0.14 145 / 0.7)',
          borderRadius: 4, borderSkipped: false,
        },
        {
          label: 'Expenses',
          data: last6.map(s => s.expenses),
          backgroundColor: 'oklch(75% 0.14 75 / 0.7)',
          borderRadius: 4, borderSkipped: false,
        },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true, position: 'bottom',
          labels: { color: 'oklch(54% 0.010 65)', font: { family: 'DM Mono', size: 10 }, boxWidth: 10, padding: 12 },
        },
        tooltip: {
          backgroundColor: 'oklch(17% 0.012 50)',
          borderColor: 'oklch(25% 0.010 52 / 0.55)',
          borderWidth: 1, titleColor: 'oklch(91% 0.008 82)', bodyColor: 'oklch(91% 0.008 82)',
          callbacks: { label: ctx => ` ₹${fmtINR(ctx.raw as number)}` },
        },
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: 'oklch(54% 0.010 65)', font: { family: 'DM Mono', size: 9 } } },
        y: {
          grid: { color: 'oklch(25% 0.010 52 / 0.35)' },
          ticks: { color: 'oklch(54% 0.010 65)', font: { family: 'DM Mono', size: 9 }, callback: v => '₹' + fmtINR(v as number) },
        },
      },
    },
  });
}

/** Renders horizontal category breakdown bars (replaces donut as primary) */
export function renderCategoryBars(transactions: Transaction[], settings: Settings): void {
  const thisMo = monthKey(todayStr());
  const moExp  = transactions.filter(t => t.type === 'expense' && monthKey(t.date) === thisMo);
  const totals = categoryTotals(moExp);
  const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const total  = sorted.reduce((s, [, v]) => s + v, 0);

  const el = document.getElementById('catBars')!;
  if (!el) return;

  if (sorted.length === 0) {
    el.innerHTML = '<div style="font-size:12px;color:var(--muted);padding:8px 0">No expense data this month.</div>';
    return;
  }

  el.innerHTML = sorted.map(([cat, spent]) => {
    const meta   = CATEGORIES[cat] || { color: 'oklch(54% 0.010 65)', emoji: '' };
    const pct    = ((spent / total) * 100);
    const budget = settings.budgets[cat] || 0;
    const overBudget = budget > 0 && spent > budget;
    const nearBudget = budget > 0 && spent / budget >= 0.8 && !overBudget;
    const barColor = overBudget ? 'var(--red)' : nearBudget ? 'var(--accent)' : meta.color;

    return `
      <div class="cat-row">
        <div class="cat-row-header">
          <span class="cat-name">
            <span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${meta.color};flex-shrink:0"></span>
            ${cat}
          </span>
          <span class="cat-amounts">
            <span class="cat-spent">₹${fmtINR(spent)}</span>
            ${budget > 0 ? `<span class="cat-budget">/ ₹${fmtINR(budget)}</span>` : ''}
            <span class="cat-pct" style="color:${barColor}">${pct.toFixed(0)}%</span>
          </span>
        </div>
        <div class="pbar-wrap">
          <div class="pbar" style="width:${pct.toFixed(1)}%;background:${barColor}"></div>
        </div>
      </div>
    `;
  }).join('');
}
