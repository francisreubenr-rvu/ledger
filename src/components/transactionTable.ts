import type { Transaction } from '../types';
import { CATEGORIES, INCOME_CATEGORY_META } from '../categories';
import { fmtINR, fmtDate, monthKey, escHtml } from '../formatters';
import { transactions } from '../state';

let currentPage = 1;
const PAGE_SIZE = 10;
let filterType: 'all' | 'expense' | 'income' = 'all';

export function setFilterType(t: 'all' | 'expense' | 'income'): void { filterType = t; currentPage = 1; }
export function resetPage(): void { currentPage = 1; }

function getFiltered(): Transaction[] {
  const search = (document.getElementById('searchInput') as HTMLInputElement)?.value.toLowerCase() || '';
  const cat = (document.getElementById('filterCategory') as HTMLSelectElement)?.value || '';
  const mo = (document.getElementById('filterMonth') as HTMLSelectElement)?.value || '';
  const sort = (document.getElementById('sortBy') as HTMLSelectElement)?.value || 'date-desc';

  let list = transactions.filter(e => {
    const matchSearch = !search || e.description.toLowerCase().includes(search) || (e.note || '').toLowerCase().includes(search);
    const matchCat = !cat || e.category === cat;
    const matchMo = !mo || monthKey(e.date) === mo;
    const matchType = filterType === 'all' || e.type === filterType;
    return matchSearch && matchCat && matchMo && matchType;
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
  catSel.innerHTML = '<option value="">All Categories</option>' + cats.map(c => {
    const meta = CATEGORIES[c] || INCOME_CATEGORY_META[c];
    return `<option value="${c}">${meta?.emoji || ''} ${c}</option>`;
  }).join('');
  if (cur) catSel.value = cur;

  const months = [...new Set(transactions.map(e => monthKey(e.date)))].sort().reverse();
  const moSel = document.getElementById('filterMonth') as HTMLSelectElement;
  if (!moSel) return;
  const curMo = moSel.value;
  const monthLabel = (mk: string) => {
    const [y, m] = mk.split('-');
    return new Date(+y, +m - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
  };
  moSel.innerHTML = '<option value="">All Months</option>' + months.map(m => `<option value="${m}">${monthLabel(m)}</option>`).join('');
  if (curMo) moSel.value = curMo;
}

export function renderTable(
  openModal: (id: string) => void,
  openConfirm: (id: string) => void,
): void {
  populateFilters();
  const list = getFiltered();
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
  } else {
    empty.style.display = 'none';
    tbody.innerHTML = paged.map(e => {
      const isIncome = e.type === 'income';
      const meta = CATEGORIES[e.category] || INCOME_CATEGORY_META[e.category] || { color: '#94a3b8', emoji: '📌' };
      const badgeStyle = isIncome
        ? `class="income-badge"`
        : `class="category-badge" style="background:${meta.color}1a;color:${meta.color};border:1px solid ${meta.color}33"`;
      return `<tr>
        <td style="font-family:'Space Mono',monospace;font-size:11px;color:var(--muted);white-space:nowrap">${fmtDate(e.date)}</td>
        <td>
          <div style="font-weight:600;font-size:13px">${escHtml(e.description)}${e.isRecurring ? ' <span style="font-size:10px;color:var(--accent);opacity:0.7">↻</span>' : ''}</div>
          ${e.method && !isIncome ? `<div style="font-size:10px;color:var(--muted);margin-top:2px">${e.method}</div>` : ''}
        </td>
        <td><span ${badgeStyle}>${meta.emoji} ${e.category}</span></td>
        <td class="amount-cell ${isIncome ? 'income' : ''}">${isIncome ? '+' : ''}₹${fmtINR(e.amount)}</td>
        <td style="font-size:12px;color:var(--muted);max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escHtml(e.note || '—')}</td>
        <td>
          <button class="action-btn" data-edit="${e.id}" title="Edit">✏️</button>
          <button class="action-btn delete" data-del="${e.id}" title="Delete">🗑</button>
        </td>
      </tr>`;
    }).join('');

    // Bind row actions
    tbody.querySelectorAll<HTMLButtonElement>('[data-edit]').forEach(btn => {
      btn.addEventListener('click', () => openModal(btn.dataset.edit!));
    });
    tbody.querySelectorAll<HTMLButtonElement>('[data-del]').forEach(btn => {
      btn.addEventListener('click', () => openConfirm(btn.dataset.del!));
    });
  }

  const info = document.getElementById('paginationInfo')!;
  const btns = document.getElementById('paginationBtns')!;
  info.textContent = total > 0 ? `Showing ${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(currentPage * PAGE_SIZE, total)} of ${total}` : '';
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
    if (totalPages <= 7 || Math.abs(p - currentPage) <= 1 || p === 1 || p === totalPages) {
      mkBtn(String(p), p, false, p === currentPage);
    } else if (Math.abs(p - currentPage) === 2) {
      const d = document.createElement('span');
      d.textContent = '…'; d.style.cssText = 'padding:4px 6px;color:var(--muted);font-size:12px';
      btns.appendChild(d);
    }
  }
  mkBtn('→', currentPage + 1, currentPage === totalPages);
}
