'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';

interface DeleteAccountDialogProps {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  pending: boolean;
}

export function DeleteAccountDialog({
  open,
  onConfirm,
  onCancel,
  pending,
}: DeleteAccountDialogProps) {
  const [typed, setTyped] = useState('');
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = 'delete-account-title';
  const descId = 'delete-account-desc';

  // Focus the dialog when opened
  useEffect(() => {
    if (open && dialogRef.current) {
      dialogRef.current.focus();
    }
  }, [open]);

  if (!open) return null;

  const confirmed = typed === 'DELETE';

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-[var(--overlay)] p-4 backdrop-blur-[3px]"
      onClick={onCancel}
      onKeyDown={(e) => { if (e.key === 'Escape') onCancel(); }}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descId}
    >
      <div
        ref={dialogRef}
        className="paper-sheet w-full max-w-[400px] rounded-[22px] p-9 text-center"
        onClick={e => e.stopPropagation()}
        tabIndex={-1}
      >
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--red-dim)]">
          <AlertTriangle size={24} className="text-red" />
        </div>
        <h3 id={titleId} className="font-display text-[21px] italic text-ink">Delete account?</h3>
        <p id={descId} className="mt-2 text-[13px] text-muted">
          This will permanently delete all your transactions, categories, holdings, and audit logs.
          This cannot be undone.
        </p>
        <div className="mt-5 text-left">
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              Type <strong className="font-semibold text-red">DELETE</strong> to confirm
            </span>
            <input
              type="text"
              value={typed}
              onChange={e => setTyped(e.target.value)}
              autoComplete="off"
              className="w-full rounded-[11px] border border-[var(--border)] bg-surface2 px-3 py-2.5 text-[13px] text-ink outline-none focus:border-accent"
            />
          </label>
        </div>
        <div className="mt-6 flex gap-2">
          <button
            onClick={onCancel}
            className="flex-1 rounded-full border border-[var(--border)] bg-surface2 px-4 py-2.5 text-[13px] font-semibold text-text2 transition hover:text-ink"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={!confirmed || pending}
            className="flex-1 rounded-full border border-[var(--red-dim)] bg-[var(--red-dim)] px-4 py-2.5 text-[13px] font-semibold text-red transition hover:bg-[var(--red)]/20 disabled:opacity-60"
          >
            {pending ? 'Deleting…' : 'Delete everything'}
          </button>
        </div>
      </div>
    </div>
  );
}
