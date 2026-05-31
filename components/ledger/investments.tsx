'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, X, Trash2, TrendingUp } from 'lucide-react';
import { fmtINR } from '@/lib/format';
import { addHolding, deleteHolding } from '@/app/actions';
import { toast } from 'sonner';
import type { Holding } from '@/lib/queries';

type Live = Holding & { nav: number | null; navDate: string | null; value: number; gain: number };
interface Scheme { code: string; name: string; nav: number; date: string; }

export function Investments({ holdings }: { holdings: Live[] }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [pending, start] = useTransition();

  const value = holdings.reduce((s, h) => s + h.value, 0);
  const invested = holdings.reduce((s, h) => s + h.invested, 0);
  const gain = value - invested;
  const navDate = holdings.find((h) => h.navDate)?.navDate;
  const pct = invested > 0 ? (gain / invested) * 100 : null;

  return (
    <div>
      <div className="mb-3.5 flex items-center justify-between">
        <div className="font-sans text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Investments</div>
        <button onClick={() => setAdding(true)} className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-surface2 px-2.5 py-1 text-[10px] font-semibold text-text2 transition hover:text-ink"><Plus size={11} /> Fund</button>
      </div>

      {holdings.length === 0 ? (
        <div className="py-1 text-xs text-muted">Add a mutual fund to track its real value from daily AMFI NAVs. No projections, live numbers only.</div>
      ) : (
        <>
          <div className="mb-3 flex items-baseline justify-between">
            <div>
              <div className="font-mono text-[24px] font-medium leading-none text-ink"><span className="rupee">₹</span>{fmtINR(Math.round(value))}</div>
              <div className="mt-1 text-[10px] text-muted">current value{navDate ? ` · NAV ${navDate}` : ''}</div>
            </div>
            {pct !== null && (
              <div className={`text-right ${gain >= 0 ? 'text-green' : 'text-red'}`}>
                <div className="font-mono text-[15px] font-medium">{gain >= 0 ? '+' : '−'}₹{fmtINR(Math.abs(Math.round(gain)))}</div>
                <div className="font-mono text-[10px]">{gain >= 0 ? '+' : ''}{pct.toFixed(1)}%</div>
              </div>
            )}
          </div>
          <div className="space-y-2">
            {holdings.map((h) => (
              <div key={h.id} className="group flex items-center justify-between gap-2 border-t border-[var(--border2)] pt-2">
                <div className="min-w-0">
                  <div className="truncate text-[11.5px] font-medium text-ink" title={h.scheme_name}>{h.scheme_name}</div>
                  <div className="font-mono text-[10px] text-muted2">{h.units} units{h.nav != null ? ` · NAV ₹${h.nav}` : ' · NAV n/a'}</div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <div className="font-mono text-[11.5px] text-ink">₹{fmtINR(Math.round(h.value))}</div>
                    {h.invested > 0 && <div className={`font-mono text-[9.5px] ${h.gain >= 0 ? 'text-green' : 'text-red'}`}>{h.gain >= 0 ? '+' : ''}{((h.gain / h.invested) * 100).toFixed(1)}%</div>}
                  </div>
                  <button onClick={() => start(async () => { try { await deleteHolding(h.id); router.refresh(); toast.success('Holding removed'); } catch (err) { toast.error(err instanceof Error ? err.message : 'Failed to remove'); } })} aria-label="Remove" className="rounded p-1 text-muted2 opacity-0 transition hover:bg-[var(--red-dim)] hover:text-red group-hover:opacity-100"><Trash2 size={12} /></button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {adding && <AddFund onClose={() => setAdding(false)} onAdded={() => { setAdding(false); router.refresh(); }} />}
    </div>
  );
}

function AddFund({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Scheme[]>([]);
  const [picked, setPicked] = useState<Scheme | null>(null);
  const [units, setUnits] = useState('');
  const [invested, setInvested] = useState('');
  const [searching, setSearching] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  async function search() {
    if (q.trim().length < 3) return;
    setSearching(true); setErr(null);
    try {
      const r = await fetch(`/api/nav?q=${encodeURIComponent(q)}`);
      const j = await r.json();
      setResults(j.results ?? []);
    } catch { setErr('Search failed.'); } finally { setSearching(false); }
  }
  function submit() {
    if (!picked) return setErr('Pick a fund.');
    const u = parseFloat(units); if (!u || u <= 0) return setErr('Enter units held.');
    start(async () => {
      try { await addHolding({ scheme_code: picked.code, scheme_name: picked.name, units: u, invested: parseFloat(invested) || 0 }); toast.success('Holding added'); onAdded(); }
      catch (e) { const msg = e instanceof Error ? e.message : 'Failed.'; setErr(msg); toast.error(msg); }
    });
  }

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[oklch(40%_0.02_60/0.42)] p-4 backdrop-blur-[3px]" onClick={onClose}>
      <div className="paper-sheet relative w-full max-w-[460px] rounded-[22px] p-7" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} aria-label="Close" className="absolute right-5 top-5 flex h-[30px] w-[30px] items-center justify-center rounded-[7px] text-muted transition hover:bg-surface3 hover:text-ink"><X size={17} /></button>
        <h2 className="mb-1 flex items-center gap-2 font-display text-[22px] font-medium italic text-ink"><TrendingUp size={18} className="text-accent-ink" /> Add a fund</h2>
        <p className="mb-4 text-[12px] text-muted">Search AMFI by name, pick your scheme, enter units held.</p>

        {!picked ? (
          <>
            <div className="flex gap-2">
              <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && search()} placeholder="e.g. Nifty 50 index direct growth" className="flex-1 rounded-[11px] border border-[var(--border)] bg-surface2 px-3 py-2.5 text-[13px] text-ink outline-none focus:border-accent" />
              <button onClick={search} disabled={searching} className="rounded-full bg-accent px-4 text-[13px] font-semibold text-[oklch(98%_0.01_196)] transition hover:bg-accent-ink disabled:opacity-60">{searching ? '…' : 'Find'}</button>
            </div>
            <div className="mt-3 max-h-[240px] overflow-y-auto">
              {results.map((s) => (
                <button key={s.code} onClick={() => setPicked(s)} className="block w-full rounded-[9px] px-3 py-2 text-left text-[12px] transition hover:bg-surface3">
                  <div className="font-medium text-ink">{s.name}</div>
                  <div className="font-mono text-[10px] text-muted2">NAV ₹{s.nav} · {s.date}</div>
                </button>
              ))}
              {!searching && q.length >= 3 && results.length === 0 && <div className="px-3 py-2 text-[12px] text-muted">No matches.</div>}
            </div>
          </>
        ) : (
          <>
            <div className="rounded-[11px] border border-[var(--border2)] bg-surface2 px-3 py-2">
              <div className="text-[12px] font-medium text-ink">{picked.name}</div>
              <div className="font-mono text-[10px] text-muted2">NAV ₹{picked.nav} · {picked.date}</div>
              <button onClick={() => setPicked(null)} className="mt-1 text-[10px] text-accent-ink">change</button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="block"><span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.07em] text-muted">Units held</span><input value={units} onChange={(e) => setUnits(e.target.value)} type="number" step="0.0001" className="w-full rounded-[11px] border border-[var(--border)] bg-surface2 px-3 py-2.5 font-mono text-[13px] text-ink outline-none focus:border-accent" /></label>
              <label className="block"><span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.07em] text-muted">Invested ₹ <span className="normal-case text-muted2">(optional)</span></span><input value={invested} onChange={(e) => setInvested(e.target.value)} type="number" step="0.01" className="w-full rounded-[11px] border border-[var(--border)] bg-surface2 px-3 py-2.5 font-mono text-[13px] text-ink outline-none focus:border-accent" /></label>
            </div>
            <button onClick={submit} disabled={pending} className="mt-4 w-full rounded-full bg-accent px-4 py-2.5 text-[13px] font-semibold text-[oklch(98%_0.01_196)] transition hover:bg-accent-ink disabled:opacity-60">{pending ? 'Adding…' : 'Add holding'}</button>
          </>
        )}
        {err && <div className="mt-3 rounded-[9px] border border-[oklch(52%_0.165_28/0.25)] bg-[var(--red-dim)] px-3 py-2 text-[12px] text-red">{err}</div>}
      </div>
    </div>
  );
}
