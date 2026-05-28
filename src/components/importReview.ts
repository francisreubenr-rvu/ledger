import type { Transaction } from '../types';
import { CATEGORIES, EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../categories';
import { fmtINR, fmtDate } from '../formatters';
import type { ParsedRow } from '../utils/csvParser';
import { transactions, persistTransactions } from '../state';
import { toast } from './toast';

let pending: ParsedRow[] = [];
let onCommitCallback: (() => void) | null = null;

export function openReview(rows: ParsedRow[], bankName: string, onCommit: () => void): void {
  pending = rows;
  onCommitCallback = onCommit;

  const overlay = document.getElementById('reviewOverlay')!;
  const tableBody = document.getElementById('reviewTableBody')!;

  document.getElementById('reviewBankName')!.textContent = `${bankName} — ${rows.length} transactions`;
  document.getElementById('reviewCount')!.textContent = `${rows.length}`;

  const allCats = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

  tableBody.innerHTML = rows.map((r, i) => {
    const isIncome = r.type === 'income';
    const amtClass = isIncome ? 'color:var(--green)' : 'color:var(--accent)';
    const prefix   = isIncome ? '+' : '';

    const options = allCats.map(c => {
      const meta = CATEGORIES[c];
      return `<option value="${c}" ${c === r.category ? 'selected' : ''}>${meta?.emoji || ''} ${c}</option>`;
    }).join('');

    return `
      <tr>
        <td class="review-date">${fmtDate(r.date)}</td>
        <td>
          <div class="review-desc" title="${r.raw}">${r.description}</div>
        </td>
        <td>
          <select class="review-cat-sel" data-idx="${i}">${options}</select>
        </td>
        <td class="review-amount" style="${amtClass}">${prefix}₹${fmtINR(r.amount)}</td>
        <td>
          <input type="checkbox" data-skip="${i}" ${r.type === 'income' && r.category === 'Salary' ? '' : ''} style="accent-color:var(--accent);cursor:pointer" title="Skip this row"/>
        </td>
      </tr>
    `;
  }).join('');

  overlay.classList.add('open');

  // Bind category selects
  tableBody.querySelectorAll<HTMLSelectElement>('[data-idx]').forEach(sel => {
    sel.addEventListener('change', () => {
      const idx = parseInt(sel.dataset.idx!);
      const cat = sel.value;
      pending[idx].category = cat;
      // Update type based on income categories
      pending[idx].type = INCOME_CATEGORIES.includes(cat) ? 'income' : 'expense';
    });
  });
}

export function closeReview(): void {
  document.getElementById('reviewOverlay')!.classList.remove('open');
  pending = [];
}

export function commitReview(): void {
  const skipChecks = document.querySelectorAll<HTMLInputElement>('[data-skip]:checked');
  const skipIdxs = new Set(Array.from(skipChecks).map(el => parseInt(el.dataset.skip!)));

  const toAdd: Transaction[] = pending
    .filter((_, i) => !skipIdxs.has(i))
    .map(r => ({
      id: r.id,
      type: r.type,
      amount: r.amount,
      date: r.date,
      description: r.description,
      category: r.category,
      method: r.method,
      note: r.note,
    }));

  // Deduplicate against existing by id (safe) and by date+amount+desc combo
  const existingKeys = new Set(transactions.map(t => `${t.date}|${t.amount}|${t.description.slice(0, 30)}`));
  const deduped = toAdd.filter(t => {
    const key = `${t.date}|${t.amount}|${t.description.slice(0, 30)}`;
    return !existingKeys.has(key);
  });

  const dupeCount = toAdd.length - deduped.length;

  deduped.forEach(t => transactions.push(t));
  persistTransactions();
  closeReview();

  const msg = dupeCount > 0
    ? `${deduped.length} imported, ${dupeCount} duplicates skipped.`
    : `${deduped.length} transactions imported.`;
  toast(msg, '✓');

  onCommitCallback?.();
}

export function renderReviewModal(): string {
  return `
    <div class="modal-overlay" id="reviewOverlay">
      <div class="modal review-modal" style="max-width:700px">
        <button class="close-btn" id="closeReviewBtn">✕</button>
        <div class="modal-title">Review Import</div>
        <div style="font-size:12px;color:var(--muted);margin-bottom:14px" id="reviewBankName"></div>

        <div style="font-size:12px;color:var(--muted);margin-bottom:10px">
          Review auto-assigned categories. Use the Skip checkbox to exclude a row.
          <span id="reviewCount" style="color:var(--accent);font-family:var(--f-mono)">0</span> transactions total.
        </div>

        <div style="overflow-x:auto;max-height:50dvh;overflow-y:auto">
          <table class="review-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th>Category</th>
                <th>Amount</th>
                <th>Skip</th>
              </tr>
            </thead>
            <tbody id="reviewTableBody"></tbody>
          </table>
        </div>

        <div class="modal-actions">
          <button class="btn btn-ghost" id="cancelReviewBtn">Cancel</button>
          <button class="btn btn-primary" id="commitReviewBtn">Import All</button>
        </div>
      </div>
    </div>
  `;
}
