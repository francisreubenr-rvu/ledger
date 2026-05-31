'use client';

import { useMemo, useState, useEffect, useCallback } from 'react';
import type { Transaction } from '@/types';
import { fmtINR, todayStr } from '@/lib/format';
import { dailySpendingMap } from '@/lib/metrics';

/* ── types ── */

interface Props {
  transactions: Transaction[];
  months: string[];
  onDayClick?: (date: string) => void;
}

interface DayCell {
  date: string;
  dayOfWeek: number; // 0=Mon … 6=Sun
  amount: number;
  isToday: boolean;
  isEmpty: boolean;
}

interface MonthLabel {
  label: string;
  startWeek: number;
  span: number;
}

interface TooltipState {
  date: string;
  amount: number;
  x: number;
  y: number;
}

/* ── constants ── */

const DOW_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', ''];
const DOW_LABEL_WIDTH = 24; // px for the day-of-week label column
const CELL_SIZE_DESKTOP = 14;
const CELL_GAP_DESKTOP = 3;
const CELL_SIZE_MOBILE = 11;
const CELL_GAP_MOBILE = 2;
const BREAKPOINT = 640; // matches Tailwind sm

/* ── color scale (5 levels) ── */

const LEVELS: Record<number, { bg: string; opacity: number }> = {
  0: { bg: 'var(--muted)', opacity: 0.12 },
  1: { bg: 'var(--green)', opacity: 0.22 },
  2: { bg: 'var(--green)', opacity: 0.48 },
  3: { bg: 'var(--amber)', opacity: 0.58 },
  4: { bg: 'var(--red)', opacity: 0.72 },
};

function getLevel(amount: number, maxAmount: number): number {
  if (amount === 0 || maxAmount === 0) return 0;
  const r = amount / maxAmount;
  if (r <= 0.05) return 1;
  if (r <= 0.2) return 2;
  if (r <= 0.5) return 3;
  return 4;
}

/* ── date helpers (no timezone surprises) ── */

function fmt(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function mondayBefore(d: Date): Date {
  const c = new Date(d);
  const dow = c.getDay(); // 0=Sun
  c.setDate(c.getDate() + (dow === 0 ? -6 : 1 - dow));
  return c;
}

function sundayAfter(d: Date): Date {
  const c = new Date(d);
  const dow = c.getDay();
  c.setDate(c.getDate() + (dow === 0 ? 0 : 7 - dow));
  return c;
}

function shortMonth(mk: string): string {
  const [y, m] = mk.split('-');
  return new Date(+y, +m - 1, 1).toLocaleDateString('en-US', { month: 'short' });
}

function formatDateLabel(d: string): string {
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/* ── component ── */

export default function CalendarHeatmap({ transactions, months, onDayClick }: Props) {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < BREAKPOINT);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const cellSize = isMobile ? CELL_SIZE_MOBILE : CELL_SIZE_DESKTOP;
  const cellGap = isMobile ? CELL_GAP_MOBILE : CELL_GAP_DESKTOP;

  /* Compute the grid once */
  const { weeks, maxAmount, monthLabels, totalWeeks } = useMemo(() => {
    if (months.length === 0) return { weeks: [], maxAmount: 0, monthLabels: [], totalWeeks: 0 };

    // trim months on mobile (last 4)
    const activeMonths = isMobile ? months.slice(-4) : months;

    const spending = dailySpendingMap(transactions);

    const firstMonth = activeMonths[0];
    const lastMonth = activeMonths[activeMonths.length - 1];
    const rangeStart = new Date(+firstMonth.slice(0, 4), +firstMonth.slice(5, 7) - 1, 1);
    const rangeEnd = new Date(+lastMonth.slice(0, 4), +lastMonth.slice(5, 7), 0, 23, 59, 59);

    const gridStart = mondayBefore(rangeStart);
    const gridEnd = sundayAfter(rangeEnd);

    const computedWeeks: { days: DayCell[] }[] = [];
    const cursor = new Date(gridStart);
    let maxAmt = 0;

    while (cursor <= gridEnd) {
      const days: DayCell[] = [];
      for (let d = 0; d < 7; d++) {
        const dateStr = fmt(cursor);
        const isInRange = cursor >= rangeStart && cursor <= rangeEnd;
        const amt = isInRange ? (spending.get(dateStr) ?? 0) : 0;
        if (amt > maxAmt) maxAmt = amt;
        days.push({
          date: dateStr,
          dayOfWeek: d,
          amount: amt,
          isToday: dateStr === todayStr(),
          isEmpty: !isInRange,
        });
        cursor.setDate(cursor.getDate() + 1);
      }
      computedWeeks.push({ days });
    }

    // build month labels
    const labels: MonthLabel[] = [];
    let curMk = '';
    let startW = 0;

    for (let wi = 0; wi < computedWeeks.length; wi++) {
      const nonEmpty = computedWeeks[wi].days.find((d) => !d.isEmpty);
      if (!nonEmpty) continue;
      const mk = nonEmpty.date.slice(0, 7);
      if (mk !== curMk) {
        if (curMk) {
          labels.push({ label: shortMonth(curMk), startWeek: startW, span: wi - startW });
        }
        curMk = mk;
        startW = wi;
      }
    }
    if (curMk) {
      labels.push({
        label: shortMonth(curMk),
        startWeek: startW,
        span: computedWeeks.length - startW,
      });
    }

    // tack year onto first month label when multiple years are present
    const years = [...new Set(activeMonths.map((m) => m.slice(0, 4)))];
    if (years.length > 1 && labels.length > 0) {
      const mk = activeMonths[0];
      labels[0] = {
        ...labels[0],
        label: shortMonth(mk) + " '" + mk.slice(2, 4),
      };
    }

    return {
      weeks: computedWeeks,
      maxAmount: maxAmt,
      monthLabels: labels,
      totalWeeks: computedWeeks.length,
    };
  }, [transactions, months, isMobile]);

  /* ── hover handlers ── */

  const handleMouseEnter = useCallback(
    (day: DayCell, e: React.MouseEvent) => {
      if (day.isEmpty) return;
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      setTooltip({
        date: day.date,
        amount: day.amount,
        x: rect.left + rect.width / 2,
        y: rect.top - 6,
      });
    },
    [],
  );

  const handleMouseLeave = useCallback(() => setTooltip(null), []);

  if (totalWeeks === 0) return null;

  /* ── render ── */

  return (
    <div className="relative overflow-x-auto" style={{ margin: '0 -4px' }}>
      <div className="inline-flex flex-col" style={{ padding: '0 4px' }}>
        {/* month labels row */}
        <div
          className="grid"
          style={{
            gridTemplateColumns: `${DOW_LABEL_WIDTH}px repeat(${totalWeeks}, ${cellSize}px)`,
            gap: `${cellGap}px`,
            marginBottom: 2,
          }}
        >
          <div /> {/* spacer */}
          {monthLabels.map((ml, i) => (
            <div
              key={i}
              className="truncate text-[9px] font-mono font-medium leading-none"
              style={{
                gridColumn: `${ml.startWeek + 2} / span ${ml.span}`,
                color: 'var(--muted)',
                paddingBottom: 1,
              }}
            >
              {ml.label}
            </div>
          ))}
        </div>

        {/* DOW labels + cells */}
        <div
          className="grid"
          style={{
            gridTemplateColumns: `${DOW_LABEL_WIDTH}px repeat(${totalWeeks}, ${cellSize}px)`,
            gridTemplateRows: `repeat(7, ${cellSize}px)`,
            gap: `${cellGap}px`,
          }}
        >
          {/* day-of-week labels */}
          {DOW_LABELS.map((label, ri) => (
            <div
              key={ri}
              className="flex items-center pr-1 text-[9px] font-mono leading-none"
              style={{
                gridColumn: 1,
                gridRow: ri + 1,
                height: `${cellSize}px`,
                color: 'var(--muted)',
                justifyContent: 'flex-end',
              }}
            >
              {label}
            </div>
          ))}

          {/* cells */}
          {weeks.map((week, wi) =>
            week.days.map((day) => {
              const level = getLevel(day.amount, maxAmount);
              const { bg, opacity } = LEVELS[level];

              return (
                <div
                  key={day.date}
                  onClick={() => {
                    if (!day.isEmpty && onDayClick) onDayClick(day.date);
                  }}
                  onMouseEnter={(e) => handleMouseEnter(day, e)}
                  onMouseLeave={handleMouseLeave}
                  className={day.isEmpty ? '' : 'cursor-pointer'}
                  style={{
                    gridColumn: wi + 2,
                    gridRow: day.dayOfWeek + 1,
                    width: `${cellSize}px`,
                    height: `${cellSize}px`,
                    borderRadius: 3,
                    visibility: day.isEmpty ? 'hidden' : undefined,
                    backgroundColor: bg,
                    opacity,
                    outline: day.isToday ? `1.5px solid var(--accent)` : undefined,
                    outlineOffset: day.isToday ? 1 : undefined,
                    transition: 'opacity 0.15s',
                  }}
                />
              );
            }),
          )}
        </div>

        {/* small legend: less / more */}
        <div
          className="mt-2 flex items-center justify-end gap-1"
          style={{ color: 'var(--muted)' }}
        >
          <span className="text-[9px] font-mono">Less</span>
          {[0, 1, 2, 3, 4].map((l) => {
            const { bg, opacity } = LEVELS[l];
            return (
              <div
                key={l}
                className="rounded-sm"
                style={{
                  width: 10,
                  height: 10,
                  backgroundColor: bg,
                  opacity: l === 0 ? 0.12 : opacity,
                  borderRadius: 2,
                }}
              />
            );
          })}
          <span className="text-[9px] font-mono">More</span>
        </div>
      </div>

      {/* tooltip */}
      {tooltip && (
        <div
          className="pointer-events-none fixed z-50 rounded-md px-2.5 py-1.5 text-xs shadow-lg"
          style={{
            left: tooltip.x,
            top: tooltip.y,
            transform: 'translate(-50%, -100%)',
            backgroundColor: 'var(--surface2)',
            border: '1px solid var(--border)',
            whiteSpace: 'nowrap',
          }}
        >
          <div style={{ color: 'var(--ink)', fontWeight: 600 }}>
            {formatDateLabel(tooltip.date)}
          </div>
          <div style={{ color: 'var(--muted)', fontFamily: 'var(--font-mono, DM Mono, monospace)' }}>
            {'₹'}{fmtINR(tooltip.amount)}
          </div>
        </div>
      )}
    </div>
  );
}
