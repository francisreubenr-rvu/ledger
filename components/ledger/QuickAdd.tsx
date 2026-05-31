'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Camera, Image, Loader2, Check, Pencil, ClipboardPaste } from 'lucide-react';
import type { Category, PaymentMethod, Transaction } from '@/types';
import { todayStr } from '@/lib/format';
import { saveTransaction } from '@/app/actions';
import { toast } from 'sonner';

interface ParsedData {
  merchant: string;
  amount: number;
  category: string;
  date: string;
  method: string;
  note: string;
  confidence: 'high' | 'medium' | 'low';
}

export function QuickAdd({
  open,
  onClose,
  categories,
  paymentMethods,
  onSaved,
  onEditFallback,
}: {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  paymentMethods: PaymentMethod[];
  onSaved: () => void;
  onEditFallback: (data: Partial<Transaction>) => void;
}) {
  const [rawInput, setRawInput] = useState('');
  const [phase, setPhase] = useState<'input' | 'parsing' | 'result' | 'error'>('input');
  const [parsed, setParsed] = useState<ParsedData | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editAmount, setEditAmount] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editMethod, setEditMethod] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editNote, setEditNote] = useState('');
  const [saving, setSaving] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Focus the textarea on open
  useEffect(() => {
    if (open) {
      setRawInput('');
      setPhase('input');
      setParsed(null);
      setEditMode(false);
      setTimeout(() => textRef.current?.focus(), 100);
    }
  }, [open]);

  // Reset edit fields when parsed data changes
  useEffect(() => {
    if (parsed) {
      setEditAmount(String(parsed.amount || ''));
      setEditCategory(parsed.category);
      setEditMethod(parsed.method);
      setEditDate(parsed.date);
      setEditNote(parsed.note);
    }
  }, [parsed]);

  // ── Submit text to parse ──────────────────────────────────────────

  const submitParse = useCallback(async (input: string) => {
    if (!input.trim()) return;
    setPhase('parsing');
    try {
      const res = await fetch('/api/parse-transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: input.trim() }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Parse failed' }));
        throw new Error(err.error || 'Parse failed');
      }
      const data: ParsedData = await res.json();
      if (data.amount > 0 || data.category) {
        setParsed(data);
        setPhase('result');
      } else {
        setPhase('error');
        fallbackToDialog(input);
      }
    } catch {
      setPhase('error');
      fallbackToDialog(input);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Image submission ──────────────────────────────────────────────

  const submitImage = useCallback(async (base64: string) => {
    setPhase('parsing');
    try {
      const res = await fetch('/api/parse-transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64 }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Parse failed' }));
        throw new Error(err.error || 'Parse failed');
      }
      const data: ParsedData = await res.json();
      if (data.amount > 0 || data.category) {
        setParsed(data);
        setPhase('result');
      } else {
        setPhase('error');
        toast.error('Could not read the receipt. Try typing the details.');
      }
    } catch {
      setPhase('error');
      toast.error('Failed to parse image. Try typing the details.');
    }
  }, []);

  // ── Paste handler ─────────────────────────────────────────────────

  useEffect(() => {
    if (!open) return;
    const handler = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      // Check for pasted image first
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          e.preventDefault();
          const file = item.getAsFile();
          if (!file) continue;
          const reader = new FileReader();
          reader.onloadend = () => {
            const b64 = reader.result as string;
            setRawInput('[Receipt image pasted]');
            submitImage(b64);
          };
          reader.readAsDataURL(file);
          return;
        }
      }

      // Check for pasted text
      const text = e.clipboardData?.getData('text');
      if (text && text.trim()) {
        e.preventDefault();
        setRawInput(text);
        submitParse(text);
      }
    };
    document.addEventListener('paste', handler);
    return () => document.removeEventListener('paste', handler);
  }, [open, submitParse, submitImage]);

  // ── Camera / file upload ──────────────────────────────────────────

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      const b64 = reader.result as string;
      setRawInput('[Receipt image]');
      submitImage(b64);
    };
    reader.readAsDataURL(file);
    // Reset input so the same file can be selected again
    e.target.value = '';
  };

  // ── Fallback ──────────────────────────────────────────────────────

  function fallbackToDialog(input: string) {
    const data: Partial<Transaction> = {};
    // Try to extract what we can from the raw text
    const amountMatch = input.match(/(\d+(?:\.\d{1,2})?)/);
    if (amountMatch) data.amount = parseFloat(amountMatch[1]);
    if (input.length > 0) data.description = input.slice(0, 80);
    data.date = todayStr();
    data.method = paymentMethods[0]?.name || 'UPI';
    data.type = 'expense';
    onEditFallback(data);
    onClose();
  }

  // ── Save parsed transaction ───────────────────────────────────────

  async function handleSave() {
    if (!parsed) return;
    setSaving(true);
    try {
      const amount = editMode ? parseFloat(editAmount) : parsed.amount;
      if (!amount || amount <= 0) {
        toast.error('Amount must be greater than 0');
        setSaving(false);
        return;
      }
      const category = editMode ? editCategory : parsed.category;
      const method = editMode ? editMethod : parsed.method;
      const date = editMode ? editDate : parsed.date;
      const note = editMode ? editNote : parsed.note;

      await saveTransaction({
        type: 'expense',
        amount,
        date: date || todayStr(),
        description: parsed.merchant.slice(0, 80),
        category: category || 'Other',
        method: method || 'UPI',
        note: note || null,
        source: 'manual',
      });
      toast.success('Transaction saved');
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  // ── Form submit (from text input) ─────────────────────────────────

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitParse(rawInput);
  }

  // ── Edit existing parsed result ───────────────────────────────────

  function handleEdit() {
    if (!parsed) return;
    const data: Partial<Transaction> = {
      amount: parsed.amount,
      description: parsed.merchant.slice(0, 80),
      date: parsed.date || todayStr(),
      category: parsed.category,
      method: parsed.method,
      note: parsed.note,
      type: 'expense',
    };
    onEditFallback(data);
    onClose();
  }

  if (!open) return null;

  const expenses = categories.filter((c) => c.kind === 'expense');

  // ── Parsing animation ─────────────────────────────────────────────

  if (phase === 'parsing') {
    return (
      <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[oklch(40%_0.02_60/0.42)] p-4 backdrop-blur-[3px]">
        <div className="paper-sheet relative flex w-full max-w-[400px] flex-col items-center gap-5 rounded-[22px] p-10">
          <div className="flex gap-1.5">
            <span className="h-3 w-3 animate-bounce rounded-full bg-accent" style={{ animationDelay: '0ms' }} />
            <span className="h-3 w-3 animate-bounce rounded-full bg-accent" style={{ animationDelay: '150ms' }} />
            <span className="h-3 w-3 animate-bounce rounded-full bg-accent" style={{ animationDelay: '300ms' }} />
          </div>
          <p className="text-[13px] font-medium text-muted">Parsing your transaction&hellip;</p>
          {rawInput && (
            <p className="max-w-full truncate text-[11px] text-text2">{rawInput}</p>
          )}
        </div>
      </div>
    );
  }

  // ── Result display ────────────────────────────────────────────────

  if (phase === 'result' && parsed) {
    const pets = expenses.find((c) => c.name === (editMode ? editCategory : parsed.category));

    return (
      <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[oklch(40%_0.02_60/0.42)] p-4 backdrop-blur-[3px]" onClick={onClose}>
        <div className="paper-sheet relative w-full max-w-[440px] rounded-[22px] p-7" onClick={(e) => e.stopPropagation()}>
          <button onClick={onClose} aria-label="Close" className="absolute right-5 top-5 flex h-[30px] w-[30px] items-center justify-center rounded-[7px] text-muted transition hover:bg-surface3 hover:text-ink"><X size={17} /></button>

          <div className="mb-5 flex items-center gap-2">
            <div className="flex h-[32px] w-[32px] items-center justify-center rounded-full bg-[var(--green-dim)]">
              {parsed.confidence === 'high' ? <Check size={16} className="text-green" /> : <Loader2 size={14} className="text-amber-500" />}
            </div>
            <h2 className="font-display text-[22px] font-medium italic text-ink">
              {parsed.confidence === 'high' ? 'Parsed' : 'Best guess'}
            </h2>
            {parsed.confidence === 'low' && (
              <span className="rounded-full bg-[oklch(70%_0.09_85/0.2)] px-2 py-0.5 text-[10px] font-semibold text-amber-600">low confidence</span>
            )}
          </div>

          <div className="space-y-3">
            <ResultRow label="Merchant" value={parsed.merchant} />
            <ResultRow label="Amount" value={'₹' + parsed.amount.toFixed(2)} />
            <ResultRow
              label="Category"
              value={pets ? `${pets.emoji} ${editMode ? editCategory : parsed.category}` : (editMode ? editCategory : parsed.category)}
            />
            <ResultRow label="Date" value={editMode ? editDate : parsed.date} />
            <ResultRow label="Method" value={editMode ? editMethod : parsed.method} />
            {parsed.note && <ResultRow label="Note" value={editMode ? editNote : parsed.note} />}
          </div>

          <div className="mt-5 flex gap-2">
            <button
              onClick={handleEdit}
              className="flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-surface2 px-4 py-2.5 text-[13px] font-semibold text-text2 transition hover:text-ink"
            >
              <Pencil size={13} />
              Edit
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-accent px-4 py-2.5 text-[13px] font-semibold text-[oklch(98%_0.01_196)] transition hover:bg-accent-ink disabled:opacity-60"
            >
              {saving ? 'Saving&hellip;' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Input phase ───────────────────────────────────────────────────

  return (
    <div className="fixed inset-0 z-[200] flex items-end justify-center sm:items-center bg-[oklch(40%_0.02_60/0.42)] p-4 backdrop-blur-[3px]" onClick={onClose}>
      <div
        className="paper-sheet relative w-full max-w-[520px] rounded-t-[22px] rounded-b-none sm:rounded-[22px] p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} aria-label="Close" className="absolute right-5 top-5 flex h-[30px] w-[30px] items-center justify-center rounded-[7px] text-muted transition hover:bg-surface3 hover:text-ink"><X size={17} /></button>

        <h2 className="mb-1 font-display text-[25px] font-medium italic text-ink">Quick Add</h2>
        <p className="mb-5 text-[12px] text-muted">Paste a receipt (Ctrl+V), upload a photo, or type what happened</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <textarea
            ref={textRef}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            placeholder="e.g. paid 450 for pizza at Dominos"
            rows={4}
            className="w-full resize-none rounded-[14px] border border-[var(--border)] bg-surface2 p-4 text-[14px] text-ink outline-none transition focus:border-accent placeholder:text-text2/50"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submitParse(rawInput);
              }
            }}
          />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              title="Upload a receipt photo"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-surface2 px-3 py-2 text-[12px] font-semibold text-text2 transition hover:text-ink"
            >
              <Camera size={14} />
              Photo
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  const items = await navigator.clipboard.read();
                  for (const item of items) {
                    for (const type of item.types) {
                      if (type.startsWith('image/')) {
                        const blob = await item.getType(type);
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          setRawInput('[Receipt image from clipboard]');
                          submitImage(reader.result as string);
                        };
                        reader.readAsDataURL(blob);
                        return;
                      }
                    }
                  }
                  toast.error('No image found in clipboard');
                } catch {
                  toast.error('Could not read clipboard');
                }
              }}
              title="Paste image from clipboard"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-surface2 px-3 py-2 text-[12px] font-semibold text-text2 transition hover:text-ink"
            >
              <ClipboardPaste size={14} />
              Paste
            </button>
            <div className="flex-1" />
            <button
              type="submit"
              disabled={!rawInput.trim()}
              className="inline-flex items-center gap-1.5 rounded-full bg-accent px-5 py-2 text-[13px] font-semibold text-[oklch(98%_0.01_196)] transition hover:bg-accent-ink disabled:opacity-40"
            >
              <Loader2 size={13} className="opacity-0" />
              Parse
              <Loader2 size={13} className="opacity-0" />
            </button>
          </div>
        </form>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFile}
        />
      </div>
    </div>
  );
}

/* ── Small presentational component ── */

function ResultRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-[10px] bg-surface2 px-3.5 py-2.5">
      <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">{label}</span>
      <span className="max-w-[60%] truncate text-right text-[13px] font-medium text-ink">{value}</span>
    </div>
  );
}
