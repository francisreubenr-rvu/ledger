import { Chart } from 'chart.js/auto';
import type { Transaction, Settings } from '../types';
import { monthLabel } from '../formatters';
import { monthlySummaries } from '../metrics';

let instance: Chart | null = null;

export function renderSavingsLine(transactions: Transaction[], settings: Settings): void {
  const summaries = monthlySummaries(transactions, settings);
  const last8 = summaries.slice(-8);

  const ctx = (document.getElementById('savingsChart') as HTMLCanvasElement).getContext('2d')!;
  if (instance) instance.destroy();

  if (last8.length === 0) {
    instance = null;
    return;
  }

  const labels = last8.map(s => monthLabel(s.key));
  const rates = last8.map(s => +s.savingsRate.toFixed(1));
  const target = settings.savingsGoal;

  instance = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Savings Rate %',
          data: rates,
          borderColor: '#14b8a6',
          backgroundColor: 'rgba(20,184,166,0.08)',
          borderWidth: 2,
          pointBackgroundColor: '#14b8a6',
          pointRadius: 4,
          tension: 0.35,
          fill: true,
        },
        {
          label: `Target ${target}%`,
          data: Array(last8.length).fill(target),
          borderColor: 'rgba(245,158,11,0.6)',
          borderDash: [5, 4],
          borderWidth: 1.5,
          pointRadius: 0,
          fill: false,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: 'bottom',
          labels: { color: '#6b6b8a', font: { family: 'Syne', size: 10 }, boxWidth: 10, padding: 12 },
        },
        tooltip: {
          backgroundColor: '#161625',
          borderColor: 'rgba(20,184,166,0.3)',
          borderWidth: 1,
          titleColor: '#e8e8f0',
          bodyColor: '#e8e8f0',
          callbacks: { label: ctx => ` ${ctx.raw}%` },
        },
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: '#6b6b8a', font: { family: 'Space Mono', size: 9 } } },
        y: {
          grid: { color: 'rgba(255,255,255,0.04)' },
          ticks: { color: '#6b6b8a', font: { family: 'Space Mono', size: 9 }, callback: v => v + '%' },
          min: 0,
        },
      },
    },
  });
}
