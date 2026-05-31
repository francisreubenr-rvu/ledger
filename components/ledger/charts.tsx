'use client';

import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, Tooltip, Legend, Filler, type ChartOptions,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import type { MonthlySummary } from '@/lib/metrics';
import { monthShort, fmtINR } from '@/lib/format';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Legend, Filler);

const C = {
  green: 'oklch(50% 0.125 150)',
  greenFill: 'oklch(50% 0.125 150 / 0.10)',
  incomeFill: 'oklch(50% 0.125 150 / 0.55)',
  expenseFill: 'oklch(58% 0.014 66 / 0.5)',
  pencil: 'oklch(50% 0.013 62)',
  grid: 'oklch(48% 0.02 80 / 0.14)',
  tipBg: 'oklch(30% 0.015 56)',
  tipText: 'oklch(95% 0.01 86)',
  tipBorder: 'oklch(50% 0.10 196 / 0.4)',
  font: 'DM Mono',
};

export function SavingsTrend({ summaries }: { summaries: MonthlySummary[] }) {
  const last8 = summaries.slice(-8);
  const opts: ChartOptions<'line'> = {
    responsive: true, maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: C.tipBg, borderColor: C.tipBorder, borderWidth: 1,
        titleColor: C.tipText, bodyColor: C.tipText, padding: 9,
        callbacks: { label: (c) => c.raw === null ? ' no income' : ` ${c.raw}% saved` },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: C.pencil, font: { family: C.font, size: 9 } } },
      y: { grid: { color: C.grid }, ticks: { color: C.pencil, font: { family: C.font, size: 9 }, callback: (v) => v + '%' }, suggestedMin: 0 },
    },
  };
  return (
    <div className="h-[122px]">
      <Line
        options={opts}
        data={{
          labels: last8.map((s) => monthShort(s.key)),
          datasets: [{
            label: 'Savings rate',
            data: last8.map((s) => (s.savingsRate === null ? null : +s.savingsRate.toFixed(1))),
            borderColor: C.green, backgroundColor: C.greenFill, borderWidth: 2,
            pointBackgroundColor: C.green, pointRadius: 3, tension: 0.35, fill: true, spanGaps: false,
          }],
        }}
      />
    </div>
  );
}

export function IncomeVsSpend({ summaries }: { summaries: MonthlySummary[] }) {
  const last6 = summaries.slice(-6);
  const opts: ChartOptions<'bar'> = {
    responsive: true, maintainAspectRatio: false,
    plugins: {
      legend: { display: true, position: 'bottom', labels: { color: C.pencil, font: { family: C.font, size: 10 }, boxWidth: 10, padding: 12 } },
      tooltip: {
        backgroundColor: C.tipBg, borderColor: C.tipBorder, borderWidth: 1,
        titleColor: C.tipText, bodyColor: C.tipText, padding: 9,
        callbacks: { label: (c) => ` ₹${fmtINR(c.raw as number)}` },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: C.pencil, font: { family: C.font, size: 9 } } },
      y: { grid: { color: C.grid }, ticks: { color: C.pencil, font: { family: C.font, size: 9 }, callback: (v) => '₹' + fmtINR(v as number) } },
    },
  };
  return (
    <div className="h-[184px]">
      <Bar
        options={opts}
        data={{
          labels: last6.map((s) => monthShort(s.key)),
          datasets: [
            { label: 'Income', data: last6.map((s) => s.income), backgroundColor: C.incomeFill, borderRadius: 4, borderSkipped: false },
            { label: 'Expenses', data: last6.map((s) => s.expenses), backgroundColor: C.expenseFill, borderRadius: 4, borderSkipped: false },
          ],
        }}
      />
    </div>
  );
}
