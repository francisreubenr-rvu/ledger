'use client';

import { useRef, useState, useTransition } from 'react';
import { X, Upload, Sparkles } from 'lucide-react';
import type { Category, TxnType } from '@/types';
import { parseCSV, type ParsedRow } from '@/lib/csv';
import { BUILT_IN_TEMPLATES, type BankTemplate } from '@/lib/csv-templates';
import { fmtINR, fmtDate } from '@/lib/format';
import { importTransactions } from '@/app/actions';
import { toast } from 'sonner';

type Provider = 'gemini' | 'openrouter' | 'keyword';

export function ImportDialog({
  open, onClose, categories, onDone,
}: {
  open: boolean; onClose: () => void; categories: Category[]; onDone: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [bank, setBank] = useState('');
  const [skip, setSkip] = useState<Set<string>>(new Set());
  const [dragging, setDragging] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [provider, setProvider] = useState<Provider | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [templateId, setTemplateId] = useState<string>('');
  const [pending, start] = useTransition();

  const expenseCats = categories.filter((c) => c.kind === 'expense');
  const incomeCats = categories.filter((c) => c.kind === 'income');

  if (!open) return null;

  async function handleFile(file: File) {
    setErr(null); setProvider(null);
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'csv' && ext !== 'txt') { setErr('Please upload a CSV file (most banks export CSV from Net Banking).'); return; }
    try {
      const templateArg = templateId || undefined;
      const { rows: parsed, bankName, skipped } = parseCSV(await file.text(), templateArg);
      if (!parsed.length) { setErr('No valid transactions found in that file.'); return; }
      setRows(parsed);
      setBank(`${bankName} · ${parsed.length} found${skipped ? ` · ${skipped} skipped` : ''}`);
      setSkip(new Set());
      void aiCategorize(parsed);
    } catch (e) {
      setErr(
        (e instanceof Error ? e.message : 'Could not parse that file.')
        + ' Try selecting a specific bank format from the dropdown above, or check that the CSV columns match a supported format (Date, Description/ Narration, Debit/ Credit columns).',
      );
    }
  }

  async function aiCategorize(parsed: ParsedRow[]) {
    setAiBusy(true);
    try {
      const res = await fetch('/api/categorize', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: parsed.map((r) => ({ id: r.id, description: r.description, note: r.raw, amount: r.amount, type: r.type })) }),
      });
      if (res.ok) {
        const { results, provider } = await res.json() as { results: Record<string, string>; provider: Provider };
        setProvider(provider);
        setRows((cur) => cur.map((r) => results[r.id] ? { ...r, category: results[r.id] } : r));
      }
    } catch { /* keep keyword guesses */ }
    finally { setAiBusy(false); }
  }

  function setCat(id: string, category: string) {
    setRows((cur) => cur.map((r) => {
      if (r.id !== id) return r;
      const t: TxnType = incomeCats.some((c) => c.name === category) ? 'income'
        : category === 'Transfer' ? 'transfer'
        : expenseCats.some((c) => c.name === category) ? 'expense' : r.type;
      return { ...r, category, type: t };
    }));
  }
  const toggleSkip = (id: string) => setSkip((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  function commit() {
    const toAdd = rows.filter((r) => !skip.has(r.id));
    if (!toAdd.length) { onClose(); return; }
    start(async () => {
      try {
        const result = await importTransactions(toAdd.map((r) => ({
          type: r.type, amount: r.amount, date: r.date, description: r.description,
          category: r.category, method: r.method, note: r.raw, source: 'import', dedup_key: r.dedup_key,
        })));
        reset(); onDone(); onClose();
        toast.success(`Imported ${result.added} new transactions${result.added !== toAdd.length ? ` (${toAdd.length - result.added} duplicates skipped)` : ''}`);
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Import failed.';
        setErr(msg);
        toast.error(msg);
      }
    });
  }
  function reset() { setRows([]); setBank(''); setSkip(new Set()); setProvider(null); setErr(null); }
  function close() { reset(); onClose(); }

  const allCatNames = [...expenseCats, ...incomeCats, ...categories.filter((c) => c.kind === 'transfer')];
  const providerLabel = provider === 'gemini' ? 'Gemini' : provider === 'openrouter' ? 'OpenRouter (Gemini busy)' : provider === 'keyword' ? 'keyword rules' : '';

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[oklch(40%_0.02_60/0.42)] p-4 backdrop-blur-[3px]" onClick={close} onKeyDown={(e) => { if (e.key === 'Escape') close(); }} role="dialog" aria-modal="true" aria-label="Import transactions">
      <div className="paper-sheet relative flex max-h-[90dvh] w-full max-w-[760px] flex-col rounded-[22px] p-7" onClick={(e) => e.stopPropagation()}>
        <button onClick={close} aria-label="Close" className="absolute right-5 top-5 flex h-[30px] w-[30px] items-center justify-center rounded-[7px] text-muted transition hover:bg-surface3 hover:text-ink"><X size={17} /></button>
        <h2 className="mb-1 font-display text-[25px] font-medium italic text-ink">Import statement</h2>

        {rows.length === 0 ? (
          <>
            <p className="mb-5 text-[13px] text-muted">Drop a bank CSV (HDFC, SBI, ICICI, Kotak, Axis…). Transactions are auto-categorized; you review before saving.</p>
            <div className="mb-4 flex items-center gap-2 text-[12px] text-muted">
              <span>Bank format:</span>
              <select
                value={templateId}
                onChange={e => setTemplateId(e.target.value)}
                className="rounded-[9px] border border-[var(--border)] bg-surface2 px-3 py-1.5 text-[12px] text-ink outline-none focus:border-accent"
              >
                <option value="">Auto-detect</option>
                {BUILT_IN_TEMPLATES.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
              onClick={() => fileRef.current?.click()}
              className={`flex cursor-pointer flex-col items-center gap-3 rounded-[16px] border-[1.5px] border-dashed px-6 py-12 text-center transition ${dragging ? 'border-accent bg-[var(--accent-dim)]' : 'border-[var(--accent-line)] bg-[oklch(96.8%_0.013_86/0.6)] hover:bg-[var(--accent-dim)]'}`}>
              <div className="flex h-12 w-12 items-center justify-center rounded-[11px] bg-[var(--accent-dim)] text-accent-ink"><Upload size={20} /></div>
              <div className="text-[13.5px] font-semibold text-ink">Drop your CSV here, or click to browse</div>
              <div className="text-[11.5px] text-muted">Own-account transfers are auto-detected and excluded from spending.</div>
            </div>
            <input ref={fileRef} type="file" accept=".csv,.txt" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }} />
          </>
        ) : (
          <>
            <div className="mb-3 flex flex-wrap items-center gap-2 text-[12px] text-muted">
              <span className="font-mono">{bank}</span>
              {aiBusy && <span className="inline-flex items-center gap-1 text-accent-ink"><Sparkles size={12} className="animate-pulse" /> categorizing…</span>}
              {!aiBusy && provider && <span className="inline-flex items-center gap-1 text-accent-ink"><Sparkles size={12} /> via {providerLabel}</span>}
            </div>
            <div className="-mx-1 flex-1 overflow-y-auto rounded-[11px] border border-[var(--border2)]">
              <table className="w-full border-collapse text-[12px]">
                <thead className="sticky top-0 bg-surface"><tr className="border-b border-[var(--border)]">
                  {['Date', 'Description', 'Category', 'Amount', 'Skip'].map((h) => <th key={h} className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-[0.07em] text-muted">{h}</th>)}
                </tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className={`border-b border-[var(--border2)] ${skip.has(r.id) ? 'opacity-40' : ''}`}>
                      <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] text-muted">{fmtDate(r.date)}</td>
                      <td className="max-w-[200px] truncate px-3 py-2 font-medium text-ink" title={r.raw}>{r.description}</td>
                      <td className="px-3 py-2">
                        <select value={r.category} onChange={(e) => setCat(r.id, e.target.value)} className="min-w-[130px] rounded-[7px] border border-[var(--border)] bg-surface2 px-2 py-1 text-[11px] text-ink outline-none focus:border-accent">
                          {allCatNames.map((c) => <option key={c.name} value={c.name}>{c.emoji} {c.name}</option>)}
                        </select>
                      </td>
                      <td className={`whitespace-nowrap px-3 py-2 font-mono ${r.type === 'income' ? 'text-green' : r.type === 'transfer' ? 'text-muted' : 'text-ink'}`}>{r.type === 'income' ? '+' : r.type === 'transfer' ? '' : '−'}₹{fmtINR(r.amount)}</td>
                      <td className="px-3 py-2"><input type="checkbox" checked={skip.has(r.id)} onChange={() => toggleSkip(r.id)} className="cursor-pointer accent-[var(--accent)]" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {err && <div className="mt-3 rounded-[9px] border border-[oklch(52%_0.165_28/0.25)] bg-[var(--red-dim)] px-3 py-2 text-[12px] text-red">{err}</div>}
            <div className="mt-4 flex gap-2">
              <button onClick={reset} className="rounded-full border border-[var(--border)] bg-surface2 px-4 py-2.5 text-[13px] font-semibold text-text2 transition hover:text-ink">Choose another file</button>
              <button onClick={commit} disabled={pending} className="flex-1 rounded-full bg-accent px-4 py-2.5 text-[13px] font-semibold text-[oklch(98%_0.01_196)] transition hover:bg-accent-ink disabled:opacity-60">
                {pending ? 'Importing…' : `Import ${rows.length - skip.size} transaction${rows.length - skip.size === 1 ? '' : 's'}`}
              </button>
            </div>
          </>
        )}
        {err && rows.length === 0 && <div className="mt-3 rounded-[9px] border border-[oklch(52%_0.165_28/0.25)] bg-[var(--red-dim)] px-3 py-2 text-[12px] text-red">{err}</div>}
      </div>
    </div>
  );
}
