import './styles/base.css';
import './styles/components.css';
import './styles/layout.css';
import './styles/charts.css';

import { transactions, settings, persistTransactions } from './state';
import { todayStr, monthKey } from './formatters';
import { renderFlowBar } from './components/kpiGrid';
import { renderBarChart, renderIncomeExpenseBar, renderCategoryBars } from './charts/barChart';
import { renderCompoundWidget } from './components/compoundWidget';
import { renderModalHTML, openModal, closeModal, saveExpense, initTransactionModal } from './components/transactionModal';
import { renderSettingsDrawer, openSettings, closeSettings, bindSettingsDrawer } from './components/settingsDrawer';
import { renderTable, setFilterType, setViewMonth } from './components/transactionTable';
import { renderImportSection, bindImport } from './components/statementImport';
import { renderReviewModal, closeReview, commitReview } from './components/importReview';
import { toast } from './components/toast';

// ── Month navigation state ──
let currentViewMonth = monthKey(todayStr());

// ── Months available (for navigation) ──
function allMonths(): string[] {
  const keys = [...new Set(transactions.map(t => monthKey(t.date)))];
  const cur = monthKey(todayStr());
  if (!keys.includes(cur)) keys.push(cur);
  return keys.sort();
}

function navigateMonth(delta: number): void {
  const months = allMonths();
  const idx = months.indexOf(currentViewMonth);
  const next = months[idx + delta];
  if (!next) return;
  currentViewMonth = next;
  setViewMonth(currentViewMonth);
  updateMonthLabel();
  renderAll();
}

function updateMonthLabel(): void {
  const [y, m] = currentViewMonth.split('-');
  const label = new Date(+y, +m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const el = document.getElementById('monthLabel');
  if (el) el.textContent = label;

  // Disable next button if at current month
  const months = allMonths();
  const idx = months.indexOf(currentViewMonth);
  const nextBtn = document.getElementById('nextMonthBtn') as HTMLButtonElement | null;
  if (nextBtn) nextBtn.disabled = idx >= months.length - 1;
}

// ── Delete confirm ──
let deleteTargetId: string | null = null;
function openConfirm(id: string): void {
  deleteTargetId = id;
  document.getElementById('confirmOverlay')!.classList.add('open');
}
function closeConfirm(): void {
  document.getElementById('confirmOverlay')!.classList.remove('open');
  deleteTargetId = null;
}

// ── CSV export ──
function exportCSV(): void {
  if (transactions.length === 0) { toast('No data to export.', '⚠'); return; }
  const h = ['Date', 'Type', 'Description', 'Category', 'Amount (₹)', 'Method', 'Note'];
  const rows = transactions.map(e => [
    e.date, e.type, e.description, e.category, e.amount, e.method || '', e.note || '',
  ].map(v => `"${String(v).replace(/"/g, '""')}"`));
  const csv = [h, ...rows].map(r => r.join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = `ledger_frr_${todayStr()}.csv`;
  a.click();
  toast('Exported.', '↓');
}

// ── Render everything ──
function renderAll(): void {
  initTransactionModal(settings);
  // Update import section content if needed
  const importSec = document.getElementById('importSection');
  if (importSec) {
    const hasData = transactions.length > 0;
    importSec.outerHTML = renderImportSection(hasData);
    // Re-bind after replacing HTML
    bindImport(renderAll);
  }
  renderFlowBar(transactions, settings);
  renderBarChart(transactions, settings);
  renderIncomeExpenseBar(transactions, settings);
  renderCategoryBars(transactions, settings);
  renderCompoundWidget(transactions, settings);
  renderTable(id => openModal(id), id => openConfirm(id));
  updateMonthLabel();
}

// ── Build DOM shell ──
function buildShell(): void {
  const hasData = transactions.length > 0;

  document.getElementById('app')!.innerHTML = `
    <header>
      <div class="logo">
        <span class="logo-wordmark"><em>L</em>edger</span>
        <div class="logo-dot"></div>
      </div>

      <div class="header-center">
        <button class="month-nav-btn" id="prevMonthBtn" aria-label="Previous month">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <div class="month-label" id="monthLabel"></div>
        <button class="month-nav-btn" id="nextMonthBtn" aria-label="Next month">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      </div>

      <div class="header-right">
        <button class="btn btn-ghost btn-sm" id="exportBtn" title="Export CSV">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          CSV
        </button>
        <button class="btn btn-ghost btn-sm" id="settingsBtn" title="Settings (⌘,)">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
          Settings
        </button>
        <button class="btn btn-ghost btn-sm" id="addIncomeBtn" style="color:var(--green);border-color:oklch(66% 0.14 145 / 0.3)">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Income
        </button>
        <button class="btn btn-primary btn-sm" id="addExpenseBtn">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Expense
        </button>
      </div>
    </header>

    <main>
      ${renderImportSection(hasData)}

      <div class="flow-bar" id="flowBar"></div>

      <div class="body-grid">
        <!-- LEFT: Transaction ledger -->
        <div class="ledger-panel">
          <div class="ledger-header">
            <div class="ledger-title">Transactions</div>
            <div style="display:flex;align-items:center;gap:6px">
              <span style="font-size:11px;color:var(--muted)" id="txnCount">—</span>
            </div>
            <div class="ledger-filters">
              <input class="f-input f-search" placeholder="Search…" id="searchInput" aria-label="Search transactions"/>
              <select class="f-input" id="filterCategory" aria-label="Filter by category"></select>
              <select class="f-input" id="sortBy" aria-label="Sort order">
                <option value="date-desc">Newest</option>
                <option value="date-asc">Oldest</option>
                <option value="amount-desc">Highest</option>
                <option value="amount-asc">Lowest</option>
              </select>
              <div class="type-filter-btns" role="group" aria-label="Transaction type filter">
                <button class="type-filter-btn active" data-tf="all">All</button>
                <button class="type-filter-btn" data-tf="expense">Expenses</button>
                <button class="type-filter-btn" data-tf="income">Income</button>
              </div>
            </div>
          </div>

          <div style="overflow-x:auto">
            <table class="ledger-table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Amount</th>
                  <th>Note</th>
                  <th></th>
                </tr>
              </thead>
              <tbody id="tableBody"></tbody>
            </table>
            <div id="emptyState" class="empty-state" style="display:none">
              <div class="empty-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
              </div>
              <div class="empty-title">No transactions yet</div>
              <div class="empty-body">Import your bank statement above, or add entries manually.</div>
            </div>
          </div>

          <div class="pagination" id="pagination">
            <span id="paginationInfo"></span>
            <div class="page-btns" id="paginationBtns"></div>
          </div>
        </div>

        <!-- RIGHT: Sidebar -->
        <div class="sidebar">

          <!-- Category breakdown -->
          <div class="side-panel">
            <div class="side-title">
              This Month
              <span class="side-title-hint">by category</span>
            </div>
            <div class="side-body" id="catBars"></div>
          </div>

          <!-- Investment nudge -->
          <div class="side-panel nudge-panel">
            <div class="side-title">
              Invest your surplus
              <span class="side-title-hint">Buffett · Clason</span>
            </div>
            <div class="side-body" id="nudgePanel"></div>
          </div>

          <!-- Savings rate trend -->
          <div class="side-panel">
            <div class="side-title">
              Savings rate trend
              <span class="side-title-hint">Morgan Housel</span>
            </div>
            <div class="side-body" style="padding-bottom:8px">
              <div class="savings-chart-wrap"><canvas id="barChart"></canvas></div>
            </div>
          </div>

          <!-- Income vs Expense -->
          <div class="side-panel">
            <div class="side-title">
              Income vs Expenses
              <span class="side-title-hint">Kiyosaki</span>
            </div>
            <div class="side-body" style="padding-bottom:8px">
              <div class="chart-wrap"><canvas id="incomeExpChart"></canvas></div>
            </div>
          </div>

        </div>
      </div>
    </main>

    ${renderModalHTML()}

    <div class="modal-overlay" id="confirmOverlay">
      <div class="modal confirm-modal">
        <div class="confirm-icon">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
        </div>
        <h3>Delete transaction?</h3>
        <p>This cannot be undone. The record will be permanently removed from local storage.</p>
        <div class="modal-actions">
          <button class="btn btn-ghost" id="cancelDeleteBtn">Cancel</button>
          <button class="btn btn-danger" id="confirmDeleteBtn">Delete</button>
        </div>
      </div>
    </div>

    ${renderSettingsDrawer()}
    ${renderReviewModal()}

    <div class="modal-overlay" id="helpOverlay">
      <div class="modal" style="max-width:380px">
        <button class="close-btn" id="closeHelpBtn">✕</button>
        <div class="modal-title">Keyboard shortcuts</div>
        <table style="width:100%;border-collapse:collapse">
          ${[
            ['⌘ E', 'Add expense'],
            ['⌘ I', 'Add income'],
            ['⌘ ,', 'Settings'],
            ['⌘ /', 'Focus search'],
            ['⌘ ←  / →', 'Navigate months'],
            ['?', 'This help'],
            ['Esc', 'Close any panel'],
          ].map(([k, d]) => `
            <tr>
              <td style="padding:7px 0;border-bottom:1px solid var(--border2)">
                <span class="kbd">${k}</span>
              </td>
              <td style="padding:7px 0 7px 14px;border-bottom:1px solid var(--border2);font-size:12px;color:var(--muted)">${d}</td>
            </tr>
          `).join('')}
        </table>
      </div>
    </div>
  `;
}

// ── Bind all events ──
function bindEvents(): void {
  // Header actions
  document.getElementById('addExpenseBtn')!.addEventListener('click', () => openModal(null));
  document.getElementById('addIncomeBtn')!.addEventListener('click', () => {
    openModal(null);
    setTimeout(() => document.getElementById('typeIncome')?.click(), 60);
  });
  document.getElementById('exportBtn')!.addEventListener('click', exportCSV);
  document.getElementById('settingsBtn')!.addEventListener('click', openSettings);

  // Month nav
  document.getElementById('prevMonthBtn')!.addEventListener('click', () => navigateMonth(-1));
  document.getElementById('nextMonthBtn')!.addEventListener('click', () => navigateMonth(+1));

  // Import
  bindImport(renderAll);

  // Transaction type filter tabs
  document.querySelector('[role="group"]')!.addEventListener('click', e => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-tf]');
    if (!btn) return;
    document.querySelectorAll('.type-filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    setFilterType(btn.dataset.tf as 'all' | 'expense' | 'income');
    renderTable(id => openModal(id), id => openConfirm(id));
  });

  // Search & sort
  document.getElementById('searchInput')!.addEventListener('input', () =>
    renderTable(id => openModal(id), id => openConfirm(id)));
  document.getElementById('filterCategory')!.addEventListener('change', () =>
    renderTable(id => openModal(id), id => openConfirm(id)));
  document.getElementById('sortBy')!.addEventListener('change', () =>
    renderTable(id => openModal(id), id => openConfirm(id)));

  // Modal (add/edit)
  document.getElementById('modalOverlay')!.addEventListener('click', e => {
    if ((e.target as HTMLElement).id === 'modalOverlay') closeModal();
  });
  document.getElementById('closeModalBtn')!.addEventListener('click', closeModal);
  document.getElementById('cancelModalBtn')!.addEventListener('click', closeModal);
  document.getElementById('saveExpenseBtn')!.addEventListener('click', () => saveExpense(renderAll));

  // Delete confirm
  document.getElementById('confirmOverlay')!.addEventListener('click', e => {
    if ((e.target as HTMLElement).id === 'confirmOverlay') closeConfirm();
  });
  document.getElementById('cancelDeleteBtn')!.addEventListener('click', closeConfirm);
  document.getElementById('confirmDeleteBtn')!.addEventListener('click', () => {
    if (!deleteTargetId) return;
    const idx = transactions.findIndex(e => e.id === deleteTargetId);
    if (idx > -1) transactions.splice(idx, 1);
    persistTransactions();
    closeConfirm();
    renderAll();
    toast('Deleted.', '✓');
  });

  // Settings
  bindSettingsDrawer(renderAll);

  // Review modal
  document.getElementById('reviewOverlay')!.addEventListener('click', e => {
    if ((e.target as HTMLElement).id === 'reviewOverlay') closeReview();
  });
  document.getElementById('closeReviewBtn')!.addEventListener('click', closeReview);
  document.getElementById('cancelReviewBtn')!.addEventListener('click', closeReview);
  document.getElementById('commitReviewBtn')!.addEventListener('click', commitReview);

  // Help
  document.getElementById('helpOverlay')!.addEventListener('click', e => {
    if ((e.target as HTMLElement).id === 'helpOverlay') document.getElementById('helpOverlay')!.classList.remove('open');
  });
  document.getElementById('closeHelpBtn')!.addEventListener('click', () =>
    document.getElementById('helpOverlay')!.classList.remove('open'));

  // Keyboard
  document.addEventListener('keydown', e => {
    const mod = e.metaKey || e.ctrlKey;
    if (e.key === 'Escape') {
      closeModal(); closeConfirm(); closeSettings(); closeReview();
      document.getElementById('helpOverlay')!.classList.remove('open');
    }
    if (mod && e.key === 'e') { e.preventDefault(); openModal(null); }
    if (mod && e.key === 'i') { e.preventDefault(); openModal(null); setTimeout(() => document.getElementById('typeIncome')?.click(), 60); }
    if (mod && e.key === ',') { e.preventDefault(); openSettings(); }
    if (mod && e.key === '/') { e.preventDefault(); (document.getElementById('searchInput') as HTMLInputElement)?.focus(); }
    if (mod && e.key === 'ArrowLeft')  navigateMonth(-1);
    if (mod && e.key === 'ArrowRight') navigateMonth(+1);
    if (e.key === '?' && !mod && (e.target as HTMLElement).tagName !== 'INPUT')
      document.getElementById('helpOverlay')!.classList.add('open');
  });
}

// ── Bootstrap ──
setViewMonth(currentViewMonth);
buildShell();
bindEvents();
renderAll();
