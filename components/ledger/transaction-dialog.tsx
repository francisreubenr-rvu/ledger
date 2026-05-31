'use client';

import { useEffect, useState, useTransition } from 'react';
import { X } from 'lucide-react';
import type { Transaction, Category, TxnType } from '@/types';
import type { PaymentMethod } from '@/types';
import { todayStr } from '@/lib/format';
import { saveTransaction } from '@/app/actions';
import { toast } from 'sonner';
import { TxnInputSchema } from '@/lib/validation';

const FIELD_LABELS: Record<string, string> = {
  amount: 'Enter an amount greater than 0',
  date: 'Select a valid date',
  description: 'Description is required (max 80 characters)',
  category: 'Select a category',
  type: 'Select income, expense, or transfer',
};

export function TransactionDialog({
  open, onClose, initial, categories, paymentMethods, onSaved,
}: {
  open: boolean;
  onClose: () => void;
  initial?: Transaction | null;
  categories: Category[];
  paymentMethods: PaymentMethod[];
  onSaved: () => void;
}) {
  const [type, setType] = useState<TxnType>('expense');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayStr());
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [method, setMethod] = useState('UPI');
  const [note, setNote] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverErr, setServerErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const clearError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  useEffect(() => {
    if (!open) return;
    setFieldErrors({});
    setServerErr(null);
    if (initial) {
      setType(initial.type); setAmount(String(initial.amount)); setDate(initial.date);
      setDescription(initial.description); setCategory(initial.category);
      setMethod(initial.method); setNote(initial.note ?? '');
    } else {
      setType('expense'); setAmount(''); setDate(todayStr());
      setDescription(''); setCategory(''); setMethod('UPI'); setNote('');
    }
  }, [open, initial]);

  const catsForType = categories.filter((c) =>
    type === 'transfer' ? c.kind === 'transfer' : type === 'income' ? c.kind === 'income' : c.kind === 'expense');

  useEffect(() => {
    if (catsForType.length && !catsForType.some((c) => c.name === category)) setCategory(catsForType[0].name);
    clearError('category');
  }, [type]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!open) return null;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setServerErr(null);

    const parsed = TxnInputSchema.safeParse({
      type,
      amount: parseFloat(amount),
      date,
      description: description.trim(),
      category: category || catsForType[0]?.name || 'Other',
      method,
      note: note.trim() || null,
      source: 'manual',
    });

    if (!parsed.success) {
      const errors: Record<string, string> = {};
      let generalMsg = '';
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as string;
        if (errors[field]) continue;
        if (FIELD_LABELS[field]) errors[field] = FIELD_LABELS[field];
        else generalMsg = issue.message;
      }
      setFieldErrors(errors);
      if (generalMsg) setServerErr(generalMsg);
      return;
    }

    start(async () => {
      try {
        await saveTransaction({
          id: initial?.id,
          type: parsed.data.type,
          amount: parsed.data.amount,
          date: parsed.data.date,
          description: parsed.data.description,
          category: parsed.data.category,
          method: parsed.data.method,
          note: parsed.data.note ?? null,
          source: 'manual',
        });
        toast.success('Transaction saved');
        onSaved(); onClose();
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Save failed.';
        setServerErr(msg);
        toast.error(msg);
      }
    });
  }

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[oklch(40%_0.02_60/0.42)] p-4 backdrop-blur-[3px]" onClick={onClose}>
      <div className="paper-sheet relative w-full max-w-[480px] rounded-[22px] p-7" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} aria-label="Close" className="absolute right-5 top-5 flex h-[30px] w-[30px] items-center justify-center rounded-[7px] text-muted transition hover:bg-surface3 hover:text-ink"><X size={17} /></button>
        <h2 className="mb-5 font-display text-[25px] font-medium italic text-ink">{initial ? 'Edit transaction' : 'Add transaction'}</h2>

        {/* type toggle */}
        <div className={`mb-[18px] flex overflow-hidden rounded-full border bg-surface2 ${fieldErrors.type ? 'border-[var(--red)]' : 'border-[var(--border)]'}`}>
          {(['expense', 'income', 'transfer'] as TxnType[]).map((t) => (
            <button key={t} type="button" onClick={() => { setType(t); clearError('type'); }}
              className={`flex-1 px-3 py-2.5 text-[13px] font-semibold capitalize transition ${type === t ? (t === 'income' ? 'bg-[var(--green-dim)] text-green' : t === 'transfer' ? 'bg-surface3 text-muted' : 'bg-surface3 text-ink') : 'text-muted'}`}>
              {t === 'expense' ? 'Expense' : t === 'income' ? 'Income' : 'Transfer'}
            </button>
          ))}
        </div>
        {fieldErrors.type && <p className="text-[var(--red)] text-xs -mt-3 mb-3">{fieldErrors.type}</p>}

        <form onSubmit={submit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount (₹)" error={fieldErrors.amount}>
              <input type="number" step="0.01" min="0" value={amount} onChange={(e) => { setAmount(e.target.value); clearError('amount'); }} placeholder="0.00" className={`${inputCls} font-mono ${fieldErrors.amount ? 'border-[var(--red)]' : ''}`} autoFocus />
            </Field>
            <Field label="Date" error={fieldErrors.date}>
              <input type="date" value={date} onChange={(e) => { setDate(e.target.value); clearError('date'); }} className={`${inputCls} font-mono ${fieldErrors.date ? 'border-[var(--red)]' : ''}`} />
            </Field>
          </div>
          <Field label="Description" error={fieldErrors.description}>
            <input type="text" value={description} onChange={(e) => { setDescription(e.target.value); clearError('description'); }} placeholder="e.g. Zomato order, stipend credit…" className={`${inputCls} ${fieldErrors.description ? 'border-[var(--red)]' : ''}`} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category" error={fieldErrors.category}>
              <select value={category} onChange={(e) => { setCategory(e.target.value); clearError('category'); }} className={`${inputCls} cursor-pointer ${fieldErrors.category ? 'border-[var(--red)]' : ''}`}>
                {catsForType.map((c) => <option key={c.name} value={c.name}>{c.emoji} {c.name}</option>)}
              </select>
            </Field>
            {type !== 'income' && (
              <Field label="Method">
                <select value={method} onChange={(e) => setMethod(e.target.value)} className={`${inputCls} cursor-pointer`}>
                  {paymentMethods.map((pm) => <option key={pm.id} value={pm.name}>{pm.icon} {pm.name}</option>)}
                </select>
              </Field>
            )}
          </div>
          <Field label="Note (optional)"><input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Any detail…" className={inputCls} /></Field>

          {serverErr && <div className="rounded-[9px] border border-[oklch(52%_0.165_28/0.25)] bg-[var(--red-dim)] px-3 py-2 text-[12px] text-red">{serverErr}</div>}

          <div className="flex gap-2 pt-1">
            <button type="button" onClick={onClose} className="flex-1 rounded-full border border-[var(--border)] bg-surface2 px-4 py-2.5 text-[13px] font-semibold text-text2 transition hover:text-ink">Cancel</button>
            <button type="submit" disabled={pending} className="flex-1 rounded-full bg-accent px-4 py-2.5 text-[13px] font-semibold text-[oklch(98%_0.01_196)] transition hover:bg-accent-ink disabled:opacity-60">{pending ? 'Saving…' : 'Save'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

const inputCls = 'w-full rounded-[11px] border border-[var(--border)] bg-surface2 px-3 py-2.5 text-[13px] text-ink outline-none focus:border-accent';
function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.07em] text-muted">{label}</span>{children}{error && <p className="text-[var(--red)] text-xs mt-1">{error}</p>}</label>;
}
