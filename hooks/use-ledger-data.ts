'use client';

import { useQuery } from '@tanstack/react-query';
import type { Transaction, Category } from '@/types';
import type { Holding } from '@/lib/queries';

// Create prefetch-compatible query keys
export const ledgerKeys = {
  all: ['ledger'] as const,
  transactions: () => [...ledgerKeys.all, 'transactions'] as const,
  categories: () => [...ledgerKeys.all, 'categories'] as const,
  holdings: () => [...ledgerKeys.all, 'holdings'] as const,
};

// These hooks consume initial data passed as props (from server component)
// but would refetch if the user navigates away and back
export function useTransactions(initial: Transaction[]) {
  return useQuery<Transaction[]>({
    queryKey: ledgerKeys.transactions(),
    queryFn: async () => {
      const res = await fetch('/api/transactions');
      if (!res.ok) throw new Error('Failed to fetch');
      return res.json() as Promise<Transaction[]>;
    },
    initialData: initial,
    staleTime: 30_000,
  });
}

export function useCategories(initial: Category[]) {
  return useQuery<Category[]>({
    queryKey: ledgerKeys.categories(),
    queryFn: async () => {
      const res = await fetch('/api/categories');
      if (!res.ok) throw new Error('Failed to fetch');
      return res.json() as Promise<Category[]>;
    },
    initialData: initial,
    staleTime: 60_000, // categories change rarely
  });
}

export function useHoldings(initial: any[]) {
  return useQuery<any[]>({
    queryKey: ledgerKeys.holdings(),
    queryFn: async () => {
      const res = await fetch('/api/holdings');
      if (!res.ok) throw new Error('Failed to fetch');
      return res.json() as Promise<any[]>;
    },
    initialData: initial,
    staleTime: 60_000,
  });
}
