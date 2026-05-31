'use client';

import { fmtINR } from '@/lib/format';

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

function Metric({
  label,
  value,
  color,
  sub,
}: {
  label: string;
  value: React.ReactNode;
  color?: string;
  sub?: string;
}) {
  return (
    <div className="relative min-w-[46%] flex-1 px-5 py-[18px] text-center sm:min-w-0">
      <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
        {label}
      </div>
      <div
        className="font-mono text-[18px] font-medium tracking-[-0.02em]"
        style={{ color: color || 'var(--ink)' }}
      >
        {value}
      </div>
      {sub && <div className="mt-1 text-[10px] text-muted2">{sub}</div>}
    </div>
  );
}

function Mono({ n }: { n: number }) {
  return (
    <>
      <span className="rupee">₹</span>
      {fmtINR(n)}
    </>
  );
}

/* ── component ── */

interface HeroMetricsProps {
  income: number;
  spent: number;
  transfers: number;
  net: number;
  rate: number | null;
  mom: number | null;
  hasTransactions: boolean;
}

export function HeroMetrics({
  income,
  spent,
  transfers,
  net,
  rate,
  mom,
  hasTransactions,
}: HeroMetricsProps) {
  // hero figure with 3 branches
  let heroMain: React.ReactNode;
  let heroCaption: string;
  let heroColor: string;

  if (rate !== null) {
    const r = Math.round(rate);
    heroMain = (
      <>
        {r}
        <span className="text-[0.44em] not-italic text-muted2 ml-1">%</span>
      </>
    );
    heroCaption = r >= 0 ? 'of income saved this month' : 'overspent vs income this month';
    heroColor = r >= 0 ? 'var(--green)' : 'var(--red)';
  } else if (hasTransactions) {
    heroMain = (
      <>
        <span className="rupee">₹</span>
        {fmtINR(Math.abs(net))}
      </>
    );
    heroCaption =
      net >= 0
        ? 'net this month · no income recorded'
        : 'net spend this month · no income recorded';
    heroColor = net >= 0 ? 'var(--ink)' : 'var(--red)';
  } else {
    heroMain = '—';
    heroCaption = 'no transactions this month';
    heroColor = 'var(--muted2)';
  }

  return (
    <section className="paper-sheet overflow-hidden rounded-[22px] px-6 py-9 sm:px-11">
      <Eyebrow>This month</Eyebrow>
      <div className="mt-7 text-center" aria-live="polite" aria-atomic="true">
        <div
          className="font-display text-[64px] font-medium italic leading-[0.82] tracking-[-0.045em] sm:text-[104px]"
          style={{ color: heroColor }}
        >
          {heroMain}
        </div>
        <div className="mt-3 text-[13.5px] font-medium text-muted">{heroCaption}</div>
        {mom !== null && (
          <div
            className={`mt-3 inline-block rounded-full border px-3 py-1 font-mono text-xs font-medium ${mom >= 0 ? 'border-[oklch(50%_0.125_150/0.22)] bg-[var(--green-dim)] text-green' : 'border-[oklch(52%_0.165_28/0.22)] bg-[var(--red-dim)] text-red'}`}
          >
            {mom >= 0 ? '+' : ''}
            {mom.toFixed(1)} pts vs last month
          </div>
        )}
      </div>
      <div className="mt-7 flex flex-wrap border-y border-[var(--border)]">
        <Metric
          label="Income"
          value={income > 0 ? <Mono n={income} /> : <span className="text-muted2">₹0</span>}
          color="var(--green)"
        />
        <Metric
          label="Spent"
          value={spent > 0 ? <Mono n={spent} /> : <span className="text-muted2">₹0</span>}
        />
        <Metric
          label="Net"
          value={
            <>
              {net >= 0 ? '+' : '−'}
              <Mono n={Math.abs(net)} />
            </>
          }
          color={net >= 0 ? 'var(--green)' : 'var(--red)'}
        />
        {transfers > 0 && (
          <Metric
            label="Transfers"
            value={<Mono n={transfers} />}
            color="var(--muted)"
            sub="own accounts · not counted"
          />
        )}
      </div>
    </section>
  );
}
