import { Chart } from 'chart.js/auto';
import type { Transaction } from '../types';
import { CATEGORIES } from '../categories';
import { fmtINR } from '../formatters';
import { categoryTotals } from '../metrics';

let instance: Chart | null = null;

export function renderDonutChart(transactions: Transaction[]): void {
  const expenses = transactions.filter(t => t.type === 'expense');
  const totals = categoryTotals(expenses);
  const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const total = sorted.reduce((s, [, v]) => s + v, 0);

  const center = document.getElementById('donutCenter')!;
  center.textContent = '₹' + fmtINR(total);

  const ctx = (document.getElementById('donutChart') as HTMLCanvasElement).getContext('2d')!;
  if (instance) instance.destroy();

  if (sorted.length === 0) {
    instance = new Chart(ctx, {
      type: 'doughnut',
      data: { labels: ['No data'], datasets: [{ data: [1], backgroundColor: ['#1c1c2e'], borderWidth: 0 }] },
      options: { responsive: true, maintainAspectRatio: true, plugins: { legend: { display: false }, tooltip: { enabled: false } }, cutout: '72%' },
    });
    document.getElementById('legendContainer')!.innerHTML = '<div style="color:var(--muted);font-size:12px;text-align:center;padding:12px">No data yet</div>';
    return;
  }

  instance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: sorted.map(([k]) => k),
      datasets: [{
        data: sorted.map(([, v]) => v),
        backgroundColor: sorted.map(([k]) => CATEGORIES[k]?.color || '#94a3b8'),
        borderWidth: 2,
        borderColor: '#0f0f1a',
        hoverOffset: 6,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#161625',
          borderColor: 'rgba(99,102,241,0.3)',
          borderWidth: 1,
          titleColor: '#e8e8f0',
          bodyColor: '#e8e8f0',
          callbacks: { label: ctx => ` ₹${fmtINR(ctx.raw as number)} (${((ctx.raw as number / total) * 100).toFixed(1)}%)` },
        },
      },
      cutout: '72%',
    },
  });

  document.getElementById('legendContainer')!.innerHTML = sorted.map(([cat, amt]) => {
    const pct = total > 0 ? ((amt / total) * 100).toFixed(1) : '0';
    const c = CATEGORIES[cat] || { color: '#94a3b8', emoji: '📌' };
    return `
      <div class="legend-item">
        <div class="legend-dot" style="background:${c.color}"></div>
        <span class="legend-name">${c.emoji} ${cat}</span>
        <span class="legend-amount">₹${fmtINR(amt)}</span>
        <span class="legend-pct">${pct}%</span>
      </div>
      <div class="progress-bar-wrap"><div class="progress-bar" style="width:${pct}%;background:${c.color}"></div></div>
    `;
  }).join('');
}
