import { Chart } from 'chart.js/auto';
import type { Transaction } from '../types';
import { monthKey, monthLabel, fmtINR } from '../formatters';
import { monthlySummaries } from '../metrics';
import type { Settings } from '../types';

let instance: Chart | null = null;

export function renderBarChart(transactions: Transaction[], settings: Settings): void {
  const summaries = monthlySummaries(transactions, settings);
  const last8 = summaries.slice(-8);
  const labels = last8.map(s => monthLabel(s.key));
  const incomes = last8.map(s => s.income);
  const expenses = last8.map(s => s.expenses);
  const cashFlows = last8.map(s => s.income - s.expenses);

  const ctx = (document.getElementById('barChart') as HTMLCanvasElement).getContext('2d')!;
  if (instance) instance.destroy();

  const currentMo = monthKey(new Date().toISOString().slice(0, 10));
  const isCurrentMonth = (idx: number) => last8[idx]?.key === currentMo;

  instance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Income',
          data: incomes,
          backgroundColor: last8.map((_, i) => isCurrentMonth(i) ? 'rgba(16,185,129,0.8)' : 'rgba(16,185,129,0.35)'),
          borderRadius: 5,
          borderSkipped: false,
        },
        {
          label: 'Expenses',
          data: expenses,
          backgroundColor: last8.map((_, i) => isCurrentMonth(i) ? 'rgba(99,102,241,0.85)' : 'rgba(99,102,241,0.35)'),
          borderRadius: 5,
          borderSkipped: false,
        },
        {
          label: 'Net Cash Flow',
          data: cashFlows,
          type: 'line' as const,
          borderColor: '#f59e0b',
          backgroundColor: 'rgba(245,158,11,0.1)',
          borderWidth: 2,
          pointBackgroundColor: '#f59e0b',
          pointRadius: 3,
          tension: 0.3,
          fill: false,
          yAxisID: 'y',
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
          labels: {
            color: '#6b6b8a',
            font: { family: 'Syne', size: 10 },
            boxWidth: 10,
            padding: 12,
          },
        },
        tooltip: {
          backgroundColor: '#161625',
          borderColor: 'rgba(99,102,241,0.3)',
          borderWidth: 1,
          titleColor: '#e8e8f0',
          bodyColor: '#e8e8f0',
          callbacks: { label: ctx => ` ₹${fmtINR(ctx.raw as number)}` },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: '#6b6b8a', font: { family: 'Space Mono', size: 9 } },
        },
        y: {
          grid: { color: 'rgba(255,255,255,0.04)' },
          ticks: {
            color: '#6b6b8a',
            font: { family: 'Space Mono', size: 9 },
            callback: v => '₹' + fmtINR(v as number),
          },
        },
      },
    },
  });
}
