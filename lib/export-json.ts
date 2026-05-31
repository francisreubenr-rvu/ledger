import type { Transaction } from '@/types';

/**
 * Serializes transactions as a JSON string.
 * Pretty-printed for readability.
 */
export function generateJSON(transactions: Transaction[]): string {
  return JSON.stringify(transactions, null, 2);
}
