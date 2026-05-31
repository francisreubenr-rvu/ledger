import type { Transaction } from '@/types';

export interface RoundUpSummary {
  totalRoundUps: number;
  transactionCount: number;
  roundUpAmount: number; // the round-to amount (50 or 100)
}

/**
 * Calculate the total round-up savings from card/UPI transactions.
 *
 * "Round-ups" conceptually save the spare change between the actual
 * transaction amount and the next multiple of `roundTo`. Only non-cash
 * expense transactions count (you cannot "round up" cash).
 */
export function calculateRoundUps(
  transactions: Transaction[],
  roundTo: 50 | 100 = 50,
): RoundUpSummary {
  // Only card/UPI expense transactions (exclude cash)
  const cardTxns = transactions.filter(
    t => t.type === 'expense' && t.method !== 'Cash',
  );

  let total = 0;
  for (const t of cardTxns) {
    const rounded = Math.ceil(t.amount / roundTo) * roundTo;
    total += rounded - t.amount;
  }

  return {
    totalRoundUps: Math.round(total * 100) / 100,
    transactionCount: cardTxns.length,
    roundUpAmount: roundTo,
  };
}
