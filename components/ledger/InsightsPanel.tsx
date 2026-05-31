'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import type { MonthlySummary } from '@/lib/metrics';
import type { Holding } from '@/lib/queries';
import type { Category, CategoryGroup, Transaction } from '@/types';
import { fmtINR } from '@/lib/format';
import { ErrorBoundary } from '@/components/ErrorBoundary';

const CalendarHeatmap = dynamic(() => import('./CalendarHeatmap'), {
  ssr: false,
  loading: () => <div className="h-[110px] animate-pulse bg-muted/10 rounded-lg" />,
});
const SankeyChart = dynamic(() => import('./SankeyChart'), {
  ssr: false,
  loading: () => <div className="h-[200px] animate-pulse bg-muted/10 rounded-lg" />,
});
const SavingsTrend = dynamic(() => import('./charts').then((m) => ({ default: m.SavingsTrend })), {
  loading: () => <div className="h-[120px] animate-pulse bg-muted/10 rounded-lg" />,
});
const IncomeVsSpend = dynamic(() => import('./charts').then((m) => ({ default: m.IncomeVsSpend })), {
  loading: () => <div className="h-[180px] animate-pulse bg-muted/10 rounded-lg" />,
});
const Investments = dynamic(() => import('./investments').then((m) => ({ default: m.Investments })), {
  loading: () => <div className="h-[200px] animate-pulse bg-muted/10 rounded-lg" />,
});
const RecurringSection = dynamic(() => import('./RecurringSection').then((m) => ({ default: m.RecurringSection })), {
  ssr: false,
  loading: () => <div className="h-[60px] animate-pulse bg-muted/10 rounded-lg" />,
});
const RoundUpCard = dynamic(() => import('./RoundUpCard').then((m) => ({ default: m.RoundUpCard })), {
  ssr: false,
  loading: () => <div className="h-[60px] animate-pulse bg-muted/10 rounded-lg" />,
});

type Live = Holding & {
  nav: number | null;
  navDate: string | null;
  value: number;
  gain: number;
};

interface BreakdownItem {
  name: string;
  spent: number;
  pct: number;
  color: string;
}

interface InsightsPanelProps {
  breakdown: BreakdownItem[];
  summaries: MonthlySummary[];
  holdings: Live[];
  categoryGroups?: CategoryGroup[];
  groupBreakdown?: BreakdownItem[];
  transactions: Transaction[];
  categories: Category[];
  monthLabel: string;
  allMonths: string[];
}

/* ── small presentational pieces ── */

function Eyebrow({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`inline-flex items-center gap-2.5 font-sans text-[10.5px] font-semibold uppercase tracking-[0.18em] text-muted after:h-px after:w-[34px] after:bg-[var(--accent-line)] after:content-[''] ${className}`}
    >
      {children}
    </div>
  );
}

function Section({
  title,
  children,
  last,
}: {
  title: string;
  children: React.ReactNode;
  last?: boolean;
}) {
  return (
    <div className={last ? '' : 'mb-[22px] border-b border-[var(--border2)] pb-[22px]'}>
      <div className="mb-3.5 font-sans text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
        {title}
      </div>
      {children}
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="py-1 text-xs text-muted">{children}</div>;
}

/* ── component ── */

export function InsightsPanel({ breakdown, summaries, holdings, categoryGroups, groupBreakdown, transactions, categories, monthLabel, allMonths }: InsightsPanelProps) {
  const hasGroups = categoryGroups && categoryGroups.length > 0;
  const showToggle = hasGroups && groupBreakdown;
  const [useGroups, setUseGroups] = useState(false);
  const [chartView, setChartView] = useState<'bars' | 'sankey'>('bars');
  const activeBreakdown = useGroups && groupBreakdown ? groupBreakdown : breakdown;

  return (
    <div className="paper-sheet rounded-[22px] px-6 py-6">
      <Eyebrow className="mb-5">Insights</Eyebrow>

      <Section title="Where this month went">
        {activeBreakdown.length === 0 ? (
          <Empty>No spending recorded this month.</Empty>
        ) : (
          <div>
            {showToggle && (
              <div className="mb-3.5 flex gap-1 rounded-full border border-[var(--border)] bg-surface2 p-0.5 text-[11px] font-semibold">
                <button
                  onClick={() => setUseGroups(false)}
                  className={`flex-1 rounded-full px-3 py-1.5 transition ${!useGroups ? 'bg-accent text-[oklch(98%_0.01_196)]' : 'text-muted hover:text-ink'}`}
                >
                  By Category
                </button>
                <button
                  onClick={() => setUseGroups(true)}
                  className={`flex-1 rounded-full px-3 py-1.5 transition ${useGroups ? 'bg-accent text-[oklch(98%_0.01_196)]' : 'text-muted hover:text-ink'}`}
                >
                  By Group
                </button>
              </div>
            )}
            <div className="space-y-3.5">
              {activeBreakdown.map(b => (
                <div key={b.name}>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="flex items-center gap-2 text-xs font-medium text-ink">
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ background: b.color }}
                      />
                      {b.name}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-ink">
                        ₹{fmtINR(b.spent)}
                      </span>
                      <span
                        className="w-[30px] text-right font-mono text-[10px]"
                        style={{ color: b.color }}
                      >
                        {b.pct.toFixed(0)}%
                      </span>
                    </span>
                  </div>
                  <div className="h-[5px] overflow-hidden rounded-full bg-surface3">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${b.pct}%`, background: b.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Section>

      <RecurringSection transactions={transactions} />

      <RoundUpCard transactions={transactions} />

      <Section title="Spending calendar">
        <CalendarHeatmap transactions={transactions} months={allMonths} />
      </Section>

      {/* Chart / Sankey toggle */}
      <div className="-mt-2 mb-4 flex items-center gap-1">
        <button
          onClick={() => setChartView('bars')}
          className={`rounded-md px-2.5 py-1 text-[10px] font-semibold transition ${
            chartView === 'bars'
              ? 'bg-accent/12 text-accent'
              : 'text-muted hover:text-ink'
          }`}
        >
          Charts
        </button>
        <button
          onClick={() => setChartView('sankey')}
          className={`rounded-md px-2.5 py-1 text-[10px] font-semibold transition ${
            chartView === 'sankey'
              ? 'bg-accent/12 text-accent'
              : 'text-muted hover:text-ink'
          }`}
        >
          Flow
        </button>
      </div>

      {chartView === 'bars' ? (
        <>
          <Section title="Savings rate, month by month">
            <SavingsTrend summaries={summaries} />
          </Section>

          <Section title="Income vs spending">
            <IncomeVsSpend summaries={summaries} />
          </Section>
        </>
      ) : (
        <Section title="Cash flow" last>
          <SankeyChart
            transactions={transactions}
            categories={categories}
            monthLabel={monthLabel}
          />
        </Section>
      )}

      <div>
        <ErrorBoundary title="Investments unavailable">
          <Investments holdings={holdings} />
        </ErrorBoundary>
      </div>
    </div>
  );
}
