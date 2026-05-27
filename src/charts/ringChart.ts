import { Chart } from 'chart.js/auto';
import type { Transaction, Settings } from '../types';
import { split5030 } from '../metrics';
import { fmtINR } from '../formatters';

let instance: Chart | null = null;

const COLORS = { needs: '#6366f1', wants: '#ec4899', savings: '#10b981' };

export function renderRingChart(transactions: Transaction[], settings: Settings): void {
  const split = split5030(transactions, settings);

  const ctx = (document.getElementById('ringChart') as HTMLCanvasElement).getContext('2d')!;
  if (instance) instance.destroy();

  const total = split.total || 1;
  const needsPct  = (split.needs   / total * 100);
  const wantsPct  = (split.wants   / total * 100);
  const savingsPct = (split.savings / total * 100);

  instance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Needs', 'Wants', 'Savings'],
      datasets: [{
        data: [split.needs || 0.001, split.wants || 0.001, split.savings || 0.001],
        backgroundColor: [COLORS.needs, COLORS.wants, COLORS.savings],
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
          callbacks: {
            label: ctx => ` ₹${fmtINR(ctx.raw as number)} (${((ctx.raw as number / total) * 100).toFixed(1)}%)`,
          },
        },
      },
      cutout: '68%',
    },
  });

  const legend = document.getElementById('ringLegend')!;
  const rows: Array<{ label: string; pct: number; color: string; target: number }> = [
    { label: 'Needs',   pct: needsPct,   color: COLORS.needs,   target: 50 },
    { label: 'Wants',   pct: wantsPct,   color: COLORS.wants,   target: 30 },
    { label: 'Savings', pct: savingsPct, color: COLORS.savings, target: 20 },
  ];
  legend.innerHTML = rows.map(r => `
    <div class="ring-legend-row">
      <div class="ring-dot" style="background:${r.color}"></div>
      <span class="ring-name">${r.label}</span>
      <span class="ring-pct">${r.pct.toFixed(1)}%</span>
      <span class="ring-target" style="color:${r.pct <= r.target + 5 ? 'var(--green)' : 'var(--red)'}">/ ${r.target}%</span>
    </div>
  `).join('');
}
