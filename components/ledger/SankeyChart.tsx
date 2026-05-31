'use client';

import { useMemo } from 'react';
import {
  sankey,
  sankeyLinkHorizontal,
  type SankeyNodeMinimal,
  type SankeyLinkMinimal,
} from 'd3-sankey';
import { computeSankeyData } from '@/lib/sankey-data';
import type { Transaction, Category } from '@/types';

/* ── d3-sankey type helpers ── */

interface D3Node extends SankeyNodeMinimal<D3Node, D3Link> {
  name: string;
  category?: string;
}
interface D3Link extends SankeyLinkMinimal<D3Node, D3Link> {
  _color?: string;
}

/* ── component props ── */

interface Props {
  transactions: Transaction[];
  categories: Category[];
  monthLabel: string;
}

/* ── helpers ── */

const W = 600;
const H = 380;
const NODE_W = 22;
const NODE_PAD = 14;
const MARGIN = { t: 14, r: 60, b: 14, l: 60 };

function nodeColor(category?: string): string {
  switch (category) {
    case 'income':
      return 'var(--green)';
    case 'expense':
      return 'var(--red)';
    case 'savings':
      return 'var(--accent)';
    case 'spent':
      return 'var(--muted)';
    default:
      return 'var(--muted)';
  }
}

/* ── component ── */

export default function SankeyChart({ transactions, categories, monthLabel }: Props) {
  const raw = useMemo(
    () => computeSankeyData(transactions, categories),
    [transactions, categories],
  );

  const layout = useMemo(() => {
    if (raw.nodes.length === 0 || raw.links.length === 0) return null;

    // Build d3-sankey-compatible data
    const d3Nodes: D3Node[] = raw.nodes.map((n) => ({
      name: n.name,
      category: n.category,
      sourceLinks: [],
      targetLinks: [],
    }));
    const d3Links: D3Link[] = raw.links.map((l) => ({
      source: l.source,
      target: l.target,
      value: l.value,
      // Assign a color hint from the source node's category
      _color: nodeColor(raw.nodes[l.source]?.category),
    }));

    // Run d3-sankey layout.
    // The Income → Expense → {Spent, Savings} topology naturally gives 3 columns
    // with d3-sankey's default sankeyJustify alignment.
    const gen = sankey<D3Node, D3Link>()
      .nodeWidth(NODE_W)
      .nodePadding(NODE_PAD)
      .nodeId((d) => d.name)
      .extent([
        [MARGIN.l, MARGIN.t],
        [W - MARGIN.r, H - MARGIN.t],
      ]);

    const laid = gen({ nodes: d3Nodes, links: d3Links });

    return laid;
  }, [raw]);

  /* ── empty state ── */
  if (!layout) {
    const hasIncomeOrExpense = transactions.some(
      (t) => t.type === 'income' || t.type === 'expense',
    );
    return (
      <div className="flex h-[200px] items-center justify-center text-xs text-muted">
        {hasIncomeOrExpense
          ? 'Not enough data for cash flow'
          : 'No transactions recorded'}
      </div>
    );
  }

  const linkPathGen = sankeyLinkHorizontal<D3Node, D3Link>();

  return (
    <div className="relative">
      {monthLabel && (
        <div className="mb-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
          Cash flow &middot; {monthLabel}
        </div>
      )}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        preserveAspectRatio="xMidYMid meet"
        style={{ maxHeight: `${H}px` }}
      >
        {/* ── Links ── */}
        <g>
          {layout.links.map((link, i) => {
            const d = linkPathGen(link);
            if (!d) return null;
            const targetNode = link.target as D3Node;
            const alpha = targetNode.category === 'savings' ? 0.35 : 0.18;
            return (
              <path
                key={i}
                d={d}
                fill="none"
                stroke={link._color ?? 'var(--muted)'}
                strokeOpacity={alpha}
                strokeWidth={Math.max(1.5, link.width ?? 2)}
              />
            );
          })}
        </g>

        {/* ── Nodes ── */}
        <g>
          {layout.nodes.map((node) => {
            const x0 = node.x0 ?? 0;
            const x1 = node.x1 ?? 0;
            const y0 = node.y0 ?? 0;
            const y1 = node.y1 ?? 0;
            const w = x1 - x0;
            const h = y1 - y0;
            const c = nodeColor(node.category);
            const isLeft = node.category === 'income';

            return (
              <g key={node.name}>
                {/* Node rectangle */}
                <rect
                  x={x0}
                  y={y0}
                  width={w}
                  height={Math.max(h, 2)}
                  rx={2}
                  fill={c}
                  opacity={0.85}
                />

                {/* Label */}
                <text
                  x={isLeft ? x0 - 8 : x1 + 8}
                  y={y0 + h / 2}
                  textAnchor={isLeft ? 'end' : 'start'}
                  dominantBaseline="central"
                  fill="var(--ink)"
                  className="font-mono text-[10px] leading-none"
                  style={{ fontVariationSettings: "'wght' 500" }}
                >
                  {node.name}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
