'use client';

import { useEffect, useRef } from 'react';
import { Trash2 } from 'lucide-react';

interface DeleteConfirmDialogProps {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  pending: boolean;
}

export function DeleteConfirmDialog({
  open,
  onConfirm,
  onCancel,
  pending,
}: DeleteConfirmDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = 'delete-confirm-title';
  const descId = 'delete-confirm-desc';

  // Focus the dialog when opened
  useEffect(() => {
    if (open && dialogRef.current) {
      dialogRef.current.focus();
    }
  }, [open]);

  if (!open) return null;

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
        className="paper-sheet w-full max-w-[360px] rounded-[22px] p-9 text-center"
        onClick={e => e.stopPropagation()}
        tabIndex={-1}
      >
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--red-dim)]">
          <Trash2 size={24} className="text-red" />
        </div>
        <h3 id={titleId} className="font-display text-[21px] italic text-ink">Delete transaction?</h3>
        <p id={descId} className="mt-2 text-[13px] text-muted">This cannot be undone.</p>
        <div className="mt-6 flex gap-2">
          <button
            onClick={onCancel}
            className="flex-1 rounded-full border border-[var(--border)] bg-surface2 px-4 py-2.5 text-[13px] font-semibold text-text2 transition hover:text-ink"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={pending}
            className="flex-1 rounded-full border border-[var(--red-dim)] bg-[var(--red-dim)] px-4 py-2.5 text-[13px] font-semibold text-red transition hover:bg-[var(--red)]/20 disabled:opacity-60"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
