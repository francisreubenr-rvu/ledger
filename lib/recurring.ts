import type { Transaction } from '@/types';

export interface RecurringPattern {
  description: string;
  category: string;
  amount: number;
  method: string;
  frequency: 'monthly' | 'weekly';
  confidence: number; // 0-1
  occurrences: Array<{ date: string; id: string }>;
}

/**
 * Normalize a transaction description by stripping numbers, special
 * characters, and common noise words. This lets "Swiggy #1234" and
 * "Swiggy #5678" match as the same merchant.
 */
function normalizeDesc(desc: string): string {
  return desc
    .toLowerCase()
    .replace(/\d+/g, '')             // strip numbers
    .replace(/[^a-z\s]/g, '')        // strip non-alpha
    .replace(/\b(?:order|ref|id|no|trn|txn|pay|payment|bill|inv|invoice|rcpt|receipt)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Detect recurring payment patterns from a list of transactions.
 *
 * Algorithm:
 * 1. Group expense transactions by normalized description.
 * 2. Find groups with >= 2 occurrences.
 * 3. Check if amounts are within ±10% of the median.
 * 4. Check if dates follow a regular pattern (same day of month or
 *    same day of week for weekly).
 * 5. Score confidence by number of matched occurrences.
 */
export function detectRecurring(transactions: Transaction[]): RecurringPattern[] {
  // Only consider expense transactions
  const expenses = transactions.filter(t => t.type === 'expense');
  if (expenses.length < 2) return [];

  // Group by normalized description
  const groups = new Map<string, Transaction[]>();
  for (const t of expenses) {
    const key = normalizeDesc(t.description);
    if (!key) continue;
    const group = groups.get(key) || [];
    group.push(t);
    groups.set(key, group);
  }

  const patterns: RecurringPattern[] = [];

  for (const [, group] of groups) {
    if (group.length < 2) continue;

    // Sort by date ascending
    group.sort((a, b) => a.date.localeCompare(b.date));

    // Check amounts: all within ±10% of the median
    const amounts = group.map(t => t.amount).sort((a, b) => a - b);
    const median = amounts[Math.floor(amounts.length / 2)];
    const amountTolerance = median * 0.10;

    // All amounts must be within 10% of the median
    const amountsMatch = amounts.every(a => Math.abs(a - median) <= amountTolerance);
    if (!amountsMatch) continue;

    // Determine frequency by checking date patterns
    const dates = group.map(t => t.date);
    const dayOfMonth = group.map(t => new Date(t.date + 'T00:00:00').getDate());

    // Check for monthly pattern: same day of month (within ±2 days)
    const monthDays = dayOfMonth;
    const monthDayRange = Math.max(...monthDays) - Math.min(...monthDays);
    const isMonthlyPattern = monthDayRange <= 4; // within 4 days variance

    // Check for weekly pattern: same day of week, about 7 days apart
    const dow = group.map(t => new Date(t.date + 'T00:00:00').getDay());
    const sameDayOfWeek = new Set(dow).size <= 1; // all same weekday

    // Calculate date gaps
    const gaps: number[] = [];
    for (let i = 1; i < dates.length; i++) {
      const gap = (new Date(dates[i] + 'T00:00:00').getTime() - new Date(dates[i - 1] + 'T00:00:00').getTime()) / (1000 * 60 * 60 * 24);
      gaps.push(gap);
    }

    // Monthly: gaps around 28-35 days
    const isMonthly = isMonthlyPattern && gaps.every(g => g >= 25 && g <= 35);
    // Weekly: gaps around 6-8 days
    const isWeekly = sameDayOfWeek && gaps.every(g => g >= 6 && g <= 8);

    let frequency: 'monthly' | 'weekly';
    if (isMonthly) {
      frequency = 'monthly';
    } else if (isWeekly) {
      frequency = 'weekly';
    } else {
      continue; // doesn't fit a recurring pattern
    }

    // Calculate confidence: more occurrences = higher confidence
    // Base: 0.5 for 2 occurrences, +0.15 per additional occurrence, capped at 0.95
    const confidence = Math.min(0.5 + (group.length - 2) * 0.15, 0.95);

    // Use the most common description (the longest one that appears)
    const description = group[0].description;
    const mostCommonCategory = mostFrequent(group.map(t => t.category));
    const mostCommonMethod = mostFrequent(group.map(t => t.method));

    patterns.push({
      description,
      category: mostCommonCategory,
      amount: median,
      method: mostCommonMethod,
      frequency,
      confidence,
      occurrences: group.map(t => ({ date: t.date, id: t.id })),
    });
  }

  // Sort by confidence descending
  return patterns.sort((a, b) => b.confidence - a.confidence);
}

function mostFrequent(arr: string[]): string {
  const counts = new Map<string, number>();
  let maxCount = 0;
  let maxItem = arr[0] || '';
  for (const item of arr) {
    const c = (counts.get(item) || 0) + 1;
    counts.set(item, c);
    if (c > maxCount) {
      maxCount = c;
      maxItem = item;
    }
  }
  return maxItem;
}
