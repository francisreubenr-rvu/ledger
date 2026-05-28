import type { Transaction } from '../types';
import { CATEGORIES, INCOME_CATEGORY_META } from '../categories';
import { fmtINR, monthKey, escHtml } from '../formatters';
import { transactions } from '../state';

let currentPage = 1;
const PAGE_SIZE = 20;
let filterType: 'all' | 'expense' | 'income' = 'all';
export let viewMonth = monthKey(new Date().toISOString().slice(0, 10));

export function setFilterType(t: 'all' | 'expense' | 'income'): void { filterType = t; currentPage = 1; }
export function setViewMonth(m: string): void { viewMonth = m; currentPage = 1; }
export function resetPage(): void { currentPage = 1; }

function getFiltered(): Transaction[] {
  const search = (document.getElementById('searchInput') as HTMLInputElement)?.value.toLowerCase() || '';
  const cat    = (document.getElementById('filterCategory') as HTMLSelectElement)?.value || '';
  const sort   = (document.getElementById('sortBy') as HTMLSelectElement)?.value || 'date-desc';

  let list = transactions.filter(e => {
    const ms = !search || e.description.toLowerCase().includes(search) || (e.note || '').toLowerCase().includes(search);
    return ms
      && (!cat || e.category === cat)
      && (filterType === 'all' || e.type === filterType)
      && monthKey(e.date) === viewMonth;
  });

  list.sort((a, b) => {
    if (sort === 'date-desc')   return b.date.localeCompare(a.date);
    if (sort === 'date-asc')    return a.date.localeCompare(b.date);
    if (sort === 'amount-desc') return b.amount - a.amount;
    if (sort === 'amount-asc')  return a.amount - b.amount;
    return 0;
  });
  return list;
}

export function populateFilters(): void {
  const cats = [...new Set(transactions.map(e => e.category))].sort();
  const catSel = document.getElementById('filterCategory') as HTMLSelectElement;
  if (!catSel) return;
  const cur = catSel.value;
  catSel.innerHTML = '<option value="">All categories</option>' + cats.map(c => {
    const meta = CATEGORIES[c] || INCOME_CATEGORY_META[c];
    return `<option value="${c}">${meta?.emoji || ''} ${c}</option>`;
  }).join('');
  if (cur) catSel.value = cur;
}

function groupByDate(list: Transaction[]): Map<string, Transaction[]> {
  const map = new Map<string, Transaction[]>();
  for (const t of list) {
    const key = t.date;
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(t);
  }
  return map;
}

function dayLabel(date: string): string {
  const d = new Date(date + 'T00:00:00');
  const today = new Date();
  const yesterday = new Date(); yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString())     return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' });
}

export function renderTable(
  openModal: (id: string) => void,
  openConfirm: (id: string) => void,
): void {
  populateFilters();
  const list  = getFiltered();
  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;
  const paged = list.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const tbody = document.getElementById('tableBody')!;
  const empty = document.getElementById('emptyState')!;

  document.getElementById('txnCount')!.textContent = `${total} entr${total !== 1 ? 'ies' : 'y'}`;

  if (paged.length === 0) {
    tbody.innerHTML = '';
    empty.style.display = 'block';
    document.getElementById('pagination')!.style.display = 'none';
  } else {
    empty.style.display = 'none';
    document.getElementById('pagination')!.style.display = '';

    // Group by date
    const grouped = groupByDate(paged);
    let html = '';
    let rowIdx = 0;

    for (const [date, rows] of grouped) {
      html += `<tr class="date-group-row"><td colspan="5">${dayLabel(date)}</td></tr>`;
      for (const e of rows) {
        const isIncome = e.type === 'income';
        const meta = CATEGORIES[e.category] || INCOME_CATEGORY_META[e.category] || { color: 'oklch(54% 0.010 65)', emoji: '' };
        const catStyle = isIncome
          ? 'class="income-badge"'
          : `class="cat-badge" style="background:${meta.color}15;color:${meta.color};border:1px solid ${meta.color}30"`;
        const amtClass = `td-amount${isIncome ? ' income' : ''}`;
        const delay = `style="animation:fadeUp 0.28s ease-out ${rowIdx * 25}ms both"`;

        html += `<tr ${delay} data-id="${e.id}">
          <td class="td-desc">
            <div>${escHtml(e.description)}${e.isRecurring ? '<span class="recurring-dot"></span>' : ''}</div>
            ${!isIncome && e.method ? `<div class="td-sub">${e.method}</div>` : ''}
          </td>
          <td><span ${catStyle}>${meta.emoji || ''} ${e.category}</span></td>
          <td class="${amtClass}">${isIncome ? '+' : ''}₹${fmtINR(e.amount)}</td>
          <td class="td-note" title="${escHtml(e.note || '')}">${escHtml(e.note || '—')}</td>
          <td style="white-space:nowrap">
            <button class="row-action" data-edit="${e.id}" title="Edit">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button class="row-action del" data-del="${e.id}" title="Delete">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
            </button>
          </td>
        </tr>`;
        rowIdx++;
      }
    }

    tbody.innerHTML = html;

    tbody.querySelectorAll<HTMLButtonElement>('[data-edit]').forEach(b =>
      b.addEventListener('click', () => openModal(b.dataset.edit!)));
    tbody.querySelectorAll<HTMLButtonElement>('[data-del]').forEach(b =>
      b.addEventListener('click', () => openConfirm(b.dataset.del!)));
  }

  // Pagination
  const info  = document.getElementById('paginationInfo')!;
  const btns  = document.getElementById('paginationBtns')!;
  info.textContent = total > 0 ? `${(currentPage-1)*PAGE_SIZE+1}–${Math.min(currentPage*PAGE_SIZE,total)} of ${total}` : '';
  btns.innerHTML = '';
  const mkBtn = (label: string, pg: number, disabled = false, active = false) => {
    const b = document.createElement('button');
    b.className = 'page-btn' + (active ? ' active' : '');
    b.textContent = label; b.disabled = disabled;
    b.addEventListener('click', () => { currentPage = pg; renderTable(openModal, openConfirm); });
    btns.appendChild(b);
  };
  mkBtn('←', currentPage - 1, currentPage === 1);
  for (let p = 1; p <= totalPages; p++) {
    if (totalPages <= 7 || Math.abs(p - currentPage) <= 1 || p === 1 || p === totalPages)
      mkBtn(String(p), p, false, p === currentPage);
    else if (Math.abs(p - currentPage) === 2) {
      const d = document.createElement('span');
      d.textContent = '…'; d.style.cssText = 'padding:3px 5px;color:var(--muted2);font-size:11px';
      btns.appendChild(d);
    }
  }
  mkBtn('→', currentPage + 1, currentPage === totalPages);
}
