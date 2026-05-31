import type { Transaction, Category } from '@/types';

export interface SankeyNode {
  name: string;
  category?: string;
}

export interface SankeyLink {
  source: number;
  target: number;
  value: number;
}

export interface SankeyResult {
  nodes: SankeyNode[];
  links: SankeyLink[];
}

/**
 * Compute sankey diagram data from transactions.
 *
 * Layout: Income (left, depth 0) → Expenses (middle, depth 1) → Spent + Savings (right, depth 2)
 *
 * All income is distributed proportionally across expense categories.
 * From each expense category, the actual amount spent flows to a "Spent" node,
 * and the surplus flows to a "Savings" node.
 * When there are no expenses, income flows directly to Savings.
 */
export function computeSankeyData(
  transactions: Transaction[],
  _categories: Category[],
): SankeyResult {
  // ── 1. Aggregate totals per category ──
  const incomeTotals: Record<string, number> = {};
  const expenseTotals: Record<string, number> = {};

  for (const tx of transactions) {
    if (tx.type === 'income') {
      incomeTotals[tx.category] = (incomeTotals[tx.category] || 0) + tx.amount;
    } else if (tx.type === 'expense') {
      expenseTotals[tx.category] = (expenseTotals[tx.category] || 0) + tx.amount;
    }
  }

  const incomeNames = Object.keys(incomeTotals);
  const expenseNames = Object.keys(expenseTotals);
  const totalIncome = incomeNames.reduce((s, k) => s + incomeTotals[k], 0);
  const totalExpenses = expenseNames.reduce((s, k) => s + expenseTotals[k], 0);
  const savings = totalIncome - totalExpenses;

  // ── 2. Edge cases ──
  if (totalIncome === 0 && totalExpenses === 0) {
    return { nodes: [], links: [] };
  }

  // Only expenses, no income — show what we can
  if (totalIncome === 0) {
    return {
      nodes: expenseNames.map((name) => ({ name, category: 'expense' })),
      links: [],
    };
  }

  const nodes: SankeyNode[] = [];
  const links: SankeyLink[] = [];
  const nodeIdx = new Map<string, number>();

  // ── 3. Build nodes ──

  // Income nodes (depth 0 — left column)
  for (const name of incomeNames) {
    nodeIdx.set(`inc:${name}`, nodes.length);
    nodes.push({ name, category: 'income' });
  }

  if (totalExpenses > 0) {
    // Expense nodes (depth 1 — middle column)
    for (const name of expenseNames) {
      nodeIdx.set(`exp:${name}`, nodes.length);
      nodes.push({ name, category: 'expense' });
    }

    // Spent node at depth 2 — receives the actual amount spent per category
    nodeIdx.set('spent', nodes.length);
    nodes.push({ name: 'Spent', category: 'spent' });
  }

  // Savings node at depth 2 (or depth 1 when no expenses) — receives surplus
  if (savings > 0) {
    nodeIdx.set('savings', nodes.length);
    nodes.push({ name: 'Savings', category: 'savings' });
  }

  // ── 4. Build links ──

  if (totalExpenses > 0) {
    // Income → Expense: distribute each income source proportionally
    // across expense categories based on each expense's share of total expenses.
    for (const incName of incomeNames) {
      const incAmount = incomeTotals[incName];
      for (const expName of expenseNames) {
        const value = incAmount * (expenseTotals[expName] / totalExpenses);
        if (value > 0.01) {
          links.push({
            source: nodeIdx.get(`inc:${incName}`)!,
            target: nodeIdx.get(`exp:${expName}`)!,
            value,
          });
        }
      }
    }

    // Expense → Spent: the actual amount spent per category
    for (const expName of expenseNames) {
      links.push({
        source: nodeIdx.get(`exp:${expName}`)!,
        target: nodeIdx.get('spent')!,
        value: expenseTotals[expName],
      });
    }

    // Expense → Savings: the surplus from each expense category
    if (savings > 0) {
      for (const expName of expenseNames) {
        const value = expenseTotals[expName] * (savings / totalExpenses);
        if (value > 0.01) {
          links.push({
            source: nodeIdx.get(`exp:${expName}`)!,
            target: nodeIdx.get('savings')!,
            value,
          });
        }
      }
    }
  } else {
    // No expenses — income goes directly to savings
    if (savings > 0) {
      for (const incName of incomeNames) {
        const value = incomeTotals[incName];
        if (value > 0.01) {
          links.push({
            source: nodeIdx.get(`inc:${incName}`)!,
            target: nodeIdx.get('savings')!,
            value,
          });
        }
      }
    }
  }

  return { nodes, links };
}
