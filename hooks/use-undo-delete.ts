'use client';
import { useRef, useCallback } from 'react';
import { toast } from 'sonner';

export function useUndoDelete(
  deleteFn: (id: string) => Promise<void>,
  restoreFn: (record: any) => Promise<void>,
  onRefresh: () => void,
) {
  const pendingRef = useRef<{ id: string; record: any; timeoutId: ReturnType<typeof setTimeout> } | null>(null);

  const confirmDelete = useCallback(async (id: string, record?: any) => {
    // Optimistically delete
    await deleteFn(id);
    onRefresh();

    // Show undo toast
    const toastId = toast('Transaction deleted', {
      description: 'It will be permanently removed.',
      action: {
        label: 'Undo',
        onClick: async () => {
          if (pendingRef.current) {
            clearTimeout(pendingRef.current.timeoutId);
            await restoreFn(pendingRef.current.record);
            onRefresh();
            toast.success('Transaction restored');
          }
        },
      },
      duration: 8000,
    });

    // Store for undo
    pendingRef.current = { id, record, timeoutId: setTimeout(() => {}, 8000) };

    return toastId;
  }, [deleteFn, restoreFn, onRefresh]);

  return { confirmDelete };
}
