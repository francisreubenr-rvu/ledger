'use client';

import { useState, useRef, useEffect } from 'react';
import { Download, ChevronDown } from 'lucide-react';
import type { Transaction } from '@/types';
import { todayStr } from '@/lib/format';
import { generateQIF } from '@/lib/export-qif';
import { generateJSON } from '@/lib/export-json';

type ExportFormat = 'csv' | 'qif' | 'json';

function triggerDownload(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function ExportButton({ transactions }: { transactions: Transaction[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on click outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  function doExport(format: ExportFormat) {
    setOpen(false);
    if (!transactions.length) return;

    const date = todayStr();

    switch (format) {
      case 'csv': {
        const h = ['Date', 'Type', 'Description', 'Category', 'Amount', 'Method', 'Note'];
        const rows = transactions.map(e =>
          [e.date, e.type, e.description, e.category, e.amount, e.method, e.note || '']
            .map(v => `"${String(v).replace(/"/g, '""')}"`).join(','),
        );
        triggerDownload([h.join(','), ...rows].join('\n'), `ledger_${date}.csv`, 'text/csv');
        break;
      }
      case 'qif': {
        const qif = generateQIF(transactions);
        triggerDownload(qif, `ledger_${date}.qif`, 'text/x-qif');
        break;
      }
      case 'json': {
        const json = generateJSON(transactions);
        triggerDownload(json, `ledger_${date}.json`, 'application/json');
        break;
      }
    }
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(prev => !prev)}
        title="Export transactions"
        aria-label="Export transactions"
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-surface2 px-3 py-1.5 text-xs font-semibold text-text2 transition hover:text-ink"
      >
        <Download size={12} />
        <span className="hidden sm:inline">Export</span>
        <ChevronDown size={10} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 min-w-[130px] overflow-hidden rounded-[11px] border border-[var(--border)] bg-surface shadow-lg">
          {([
            { format: 'csv' as ExportFormat, label: 'CSV' },
            { format: 'qif' as ExportFormat, label: 'QIF (YNAB/Quicken)' },
            { format: 'json' as ExportFormat, label: 'JSON' },
          ]).map(({ format, label }) => (
            <button
              key={format}
              onClick={() => doExport(format)}
              className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-xs font-medium text-text2 transition hover:bg-surface3 hover:text-ink"
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
