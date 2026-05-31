import { Skeleton } from '@/components/ui/skeleton';

/* ── Category-labelled bar widths for the breakdown section ── */
const CAT_LABEL_WIDTHS = [72, 62, 58, 50, 44, 38, 32, 26];
const CAT_BAR_FILLS = [88, 75, 62, 52, 42, 33, 26, 18];

export default function LedgerLoading() {
  return (
    <>
      {/* ── Masthead skeleton ── */}
      <header className="sticky top-0 z-[100] flex h-[60px] items-center justify-between gap-4 border-b border-[var(--border)] bg-[oklch(96.8%_0.013_86/0.82)] px-4 backdrop-blur-md sm:px-8">
        <Skeleton className="h-[26px] w-[90px]" />
        <div className="flex items-center gap-1.5">
          <Skeleton className="hidden h-[28px] w-[74px] rounded-full sm:inline-block" />
          <Skeleton className="hidden h-[28px] w-[74px] rounded-full sm:inline-block" />
          <Skeleton className="h-[28px] w-[71px] rounded-full" />
          <Skeleton className="h-[28px] w-[78px] rounded-full" />
          <Skeleton className="h-[30px] w-[30px] rounded-full" />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col gap-6 px-4 pb-14 pt-7 sm:px-8">
        {/* ── Mobile month nav skeleton ── */}
        <div className="flex items-center justify-center gap-2 sm:hidden">
          <Skeleton className="h-[30px] w-[30px] rounded-full" />
          <Skeleton className="h-[20px] w-[132px]" />
          <Skeleton className="h-[30px] w-[30px] rounded-full" />
        </div>

        {/* ── Hero metrics skeleton ── */}
        <section className="paper-sheet overflow-hidden rounded-[22px] px-6 py-9 sm:px-11">
          <Skeleton className="h-[14px] w-[80px]" />

          <div className="mt-7 text-center">
            {/* Large hero figure */}
            <Skeleton className="mx-auto h-[64px] w-[180px] sm:h-[104px] sm:w-[260px]" />
            {/* Caption */}
            <Skeleton className="mx-auto mt-3 h-[18px] w-[220px]" />
            {/* PTS badge */}
            <Skeleton className="mx-auto mt-3 h-[24px] w-[160px] rounded-full" />
          </div>

          {/* Metrics row — Income, Spent, Net, Transfers */}
          <div className="mt-7 flex flex-wrap border-y border-[var(--border)]">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="relative min-w-[46%] flex-1 px-5 py-[18px] text-center sm:min-w-0"
              >
                <div className="mb-2.5 flex justify-center">
                  <Skeleton className="h-[12px] w-[50px]" />
                </div>
                <Skeleton className="mx-auto h-[22px] w-[80px]" />
              </div>
            ))}
          </div>
        </section>

        {/* ── Main grid: ledger + insights ── */}
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_358px]">
          {/* ══════ Ledger panel skeleton ══════ */}
          <div className="paper-sheet ledger-panel relative overflow-hidden rounded-[22px]">
            <div className="px-7 pb-0 pt-6 pl-[50px]">
              <Skeleton className="h-[14px] w-[50px]" />

              {/* Filter bar */}
              <div className="mb-4 mt-5 flex flex-wrap items-center gap-2">
                <Skeleton className="h-[34px] w-[160px] rounded-[11px]" />
                <Skeleton className="h-[34px] w-[120px] rounded-[11px]" />
                <Skeleton className="h-[34px] w-[90px] rounded-[11px]" />
                <Skeleton className="h-[30px] w-[280px] rounded-full" />
              </div>

              {/* Entry count */}
              <Skeleton className="mb-2 h-[14px] w-[60px]" />
            </div>

            {/* Table skeleton — 10 rows, 5 columns */}
            <div className="overflow-x-auto pl-[50px]">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b-[1.5px] border-[var(--border)]">
                    <th className="px-4 py-2.5 text-left">
                      <Skeleton className="h-[11px] w-[80px]" />
                    </th>
                    <th className="px-4 py-2.5 text-left">
                      <Skeleton className="h-[11px] w-[68px]" />
                    </th>
                    <th className="px-4 py-2.5 text-left">
                      <Skeleton className="h-[11px] w-[56px]" />
                    </th>
                    <th className="px-4 py-2.5 text-left">
                      <Skeleton className="h-[11px] w-[44px]" />
                    </th>
                    <th className="px-4 py-2.5 text-left">
                      {/* Actions column — no header content, just spacing */}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: 10 }).map((_, i) => (
                    <tr key={i} className="border-b border-[var(--border2)]">
                      {/* Description */}
                      <td className="px-4 py-3">
                        <Skeleton
                          className="h-[16px]"
                          style={{ width: `${[70, 55, 80, 60, 75, 50, 65, 58, 72, 62][i]}%` }}
                        />
                        <Skeleton className="mt-1 h-[12px] w-[40%]" />
                      </td>
                      {/* Category */}
                      <td className="px-4 py-3">
                        <Skeleton className="h-[22px] w-[75%] rounded-full" />
                      </td>
                      {/* Amount */}
                      <td className="px-4 py-3">
                        <Skeleton
                          className="h-[16px]"
                          style={{ width: `${[60, 45, 55, 70, 50, 65, 40, 58, 48, 62][i]}%` }}
                        />
                      </td>
                      {/* Note */}
                      <td className="px-4 py-3">
                        <Skeleton
                          className="h-[14px]"
                          style={{ width: `${[50, 35, 45, 55, 40, 50, 30, 42, 48, 38][i]}%` }}
                        />
                      </td>
                      {/* Actions — Edit + Delete */}
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex gap-1">
                          <Skeleton className="h-[24px] w-[24px] rounded-[7px]" />
                          <Skeleton className="h-[24px] w-[24px] rounded-[7px]" />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination skeleton */}
            <div className="flex flex-wrap items-center justify-between border-t border-[var(--border2)] px-4 py-3.5 pl-[50px] font-mono text-[11px]">
              <Skeleton className="h-[14px] w-[90px]" />
              <div className="flex gap-1.5">
                <Skeleton className="h-[24px] w-[28px] rounded-full" />
                <Skeleton className="h-[24px] w-[38px] rounded-full" />
                <Skeleton className="h-[24px] w-[28px] rounded-full" />
              </div>
            </div>
          </div>

          {/* ══════ Insights panel skeleton ══════ */}
          <div className="paper-sheet rounded-[22px] px-6 py-6">
            <Skeleton className="h-[14px] w-[50px]" />

            {/* Where this month went — 8 category bars */}
            <div className="mb-[22px] border-b border-[var(--border2)] pb-[22px]">
              <Skeleton className="mb-3.5 h-[14px] w-[140px]" />

              <div className="space-y-3.5">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i}>
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Skeleton className="h-[6px] w-[6px] shrink-0 rounded-full" />
                        <Skeleton
                          className="h-[14px]"
                          style={{ width: `${CAT_LABEL_WIDTHS[i]}px` }}
                        />
                      </span>
                      <span className="flex items-center gap-2">
                        <Skeleton className="h-[14px] w-[50px]" />
                        <Skeleton className="h-[12px] w-[30px]" />
                      </span>
                    </div>
                    {/* Bar fill */}
                    <div className="h-[5px] overflow-hidden rounded-full bg-surface3">
                      <Skeleton
                        className="h-full rounded-full"
                        style={{ width: `${CAT_BAR_FILLS[i]}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Savings trend chart */}
            <div className="mb-[22px] border-b border-[var(--border2)] pb-[22px]">
              <Skeleton className="mb-3.5 h-[14px] w-[180px]" />
              <Skeleton className="h-[200px] w-full rounded-[16px]" />
            </div>

            {/* Income vs spending chart */}
            <div className="mb-[22px] border-b border-[var(--border2)] pb-[22px]">
              <Skeleton className="mb-3.5 h-[14px] w-[150px]" />
              <Skeleton className="h-[200px] w-full rounded-[16px]" />
            </div>

            {/* Investments section */}
            <div>
              <Skeleton className="mb-3.5 h-[14px] w-[90px]" />
              <Skeleton className="h-[100px] w-full rounded-[16px]" />
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
