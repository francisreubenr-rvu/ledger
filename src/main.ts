import './styles/base.css';
import './styles/components.css';
import './styles/layout.css';
import './styles/charts.css';

import { transactions, settings, persistTransactions } from './state';
import { todayStr } from './formatters';
import { renderKPIs } from './components/kpiGrid';
import { renderBarChart } from './charts/barChart';
import { renderSavingsLine } from './charts/savingsLine';
import { renderDonutChart } from './charts/donutChart';
import { renderRingChart } from './charts/ringChart';
import { renderCompoundWidget } from './components/compoundWidget';
import { renderBudgetBars } from './components/budgetBars';
import {
  renderModalHTML, openModal, closeModal, saveExpense, initTransactionModal,
} from './components/transactionModal';
import { renderSettingsDrawer, openSettings, closeSettings, bindSettingsDrawer } from './components/settingsDrawer';
import { renderTable, setFilterType } from './components/transactionTable';
import { toast } from './components/toast';

// ── delete confirm state ──
let deleteTargetId: string | null = null;

function openConfirm(id: string): void {
  deleteTargetId = id;
  document.getElementById('confirmOverlay')!.classList.add('open');
}
function closeConfirm(): void {
  document.getElementById('confirmOverlay')!.classList.remove('open');
  deleteTargetId = null;
}

// ── CSV Export ──
function exportCSV(): void {
  if (transactions.length === 0) { toast('No data to export.', '⚠️'); return; }
  const h = ['Date', 'Type', 'Description', 'Category', 'Amount (₹)', 'Payment Method', 'Note', 'Recurring'];
  const rows = transactions.map(e => [
    e.date, e.type, e.description, e.category, e.amount, e.method || '', e.note || '', e.isRecurring ? 'Yes' : 'No',
  ].map(v => `"${String(v).replace(/"/g, '""')}"`));
  const csv = [h, ...rows].map(r => r.join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = `ledger_frr_${todayStr()}.csv`;
  a.click();
  toast('CSV exported!', '📥');
}

// ── Render helpers ──
function renderAll(): void {
  initTransactionModal(settings);
  renderKPIs(transactions, settings);
  renderBarChart(transactions, settings);
  renderSavingsLine(transactions, settings);
  renderDonutChart(transactions);
  renderRingChart(transactions, settings);
  renderCompoundWidget(transactions, settings);
  renderBudgetSection();
  renderTable(id => openModal(id), id => openConfirm(id));
}

function renderBudgetSection(): void {
  const el = document.getElementById('budgetBarsContent');
  if (el) el.innerHTML = renderBudgetBars(transactions, settings);
}

// ── App shell ──
function buildShell(): void {
  document.getElementById('app')!.innerHTML = `
    <header>
      <div class="logo">
        <div class="logo-mark">₹</div>
        <div>
          <div class="logo-text">Ledger<span>.</span></div>
          <div class="logo-sub">Personal Finance</div>
        </div>
      </div>
      <div class="header-right">
        <div class="tab-bar" id="typeFilterBar" style="margin:0;background:transparent">
          <button class="tab-btn active" data-tf="all">All</button>
          <button class="tab-btn" data-tf="expense">Expenses</button>
          <button class="tab-btn" data-tf="income">Income</button>
        </div>
        <button class="btn btn-ghost btn-sm" id="exportBtn">↓ CSV</button>
        <button class="btn btn-ghost btn-sm" id="settingsBtn">⚙</button>
        <button class="btn btn-green" id="addIncomeBtn">+ Income</button>
        <button class="btn btn-primary" id="addExpenseBtn">+ Expense</button>
      </div>
    </header>

    <main>
      <div class="kpi-grid" id="kpiGrid"></div>

      <div id="compoundStrip" class="compound-strip"></div>

      <div class="charts-grid">
        <div class="panel" style="animation-delay:0.25s">
          <div class="panel-header">
            <span class="panel-title">Income vs Expenses</span>
            <span class="panel-title-hint" style="font-family:'Space Mono',monospace">Last 8 months</span>
          </div>
          <div class="chart-panel-body"><canvas id="barChart"></canvas></div>
        </div>

        <div class="panel" style="animation-delay:0.30s">
          <div class="panel-header">
            <span class="panel-title">Savings Rate Trend</span>
            <span class="panel-title-hint" style="font-family:'Space Mono',monospace">% of income saved</span>
          </div>
          <div class="chart-panel-body"><canvas id="savingsChart"></canvas></div>
        </div>

        <div class="panel" style="animation-delay:0.32s;display:flex;flex-direction:column">
          <div class="panel-header">
            <span class="panel-title">50 / 30 / 20</span>
            <span class="panel-title-hint">E. Warren</span>
          </div>
          <div class="ring-wrap">
            <div class="ring-canvas-wrap">
              <canvas id="ringChart"></canvas>
            </div>
          </div>
          <div class="ring-legend" id="ringLegend"></div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 300px;gap:18px;margin-bottom:22px">
        <div class="panel" style="animation-delay:0.35s;display:flex;flex-direction:column">
          <div class="panel-header">
            <span class="panel-title">By Category</span>
            <span class="panel-title-hint">All time</span>
          </div>
          <div class="donut-wrap">
            <div class="donut-canvas-wrap">
              <canvas id="donutChart"></canvas>
              <div class="donut-center">
                <div class="donut-center-label">Total</div>
                <div class="donut-center-value" id="donutCenter">₹0</div>
              </div>
            </div>
          </div>
          <div class="panel-body" style="padding-top:8px;flex:1;overflow-y:auto">
            <div id="legendContainer"></div>
          </div>
        </div>

        <div class="panel" style="animation-delay:0.38s">
          <div class="panel-header">
            <span class="panel-title">Budget Tracker</span>
            <span class="panel-title-hint">Ramsey / YNAB</span>
          </div>
          <div class="budget-section" id="budgetBarsContent"></div>
        </div>
      </div>

      <div class="panel expense-panel">
        <div class="panel-header">
          <span class="panel-title">Transactions</span>
          <span style="font-size:11px;color:var(--muted)" id="txnCount">0 entries</span>
        </div>
        <div class="filter-row">
          <input class="input input-search" placeholder="Search…" id="searchInput"/>
          <select class="input" id="filterCategory"></select>
          <select class="input" id="filterMonth"></select>
          <select class="input" id="sortBy">
            <option value="date-desc">Newest First</option>
            <option value="date-asc">Oldest First</option>
            <option value="amount-desc">Highest Amount</option>
            <option value="amount-asc">Lowest Amount</option>
          </select>
        </div>
        <div style="overflow-x:auto">
          <table>
            <thead>
              <tr>
                <th>Date</th><th>Description</th><th>Category</th>
                <th>Amount</th><th>Note</th><th></th>
              </tr>
            </thead>
            <tbody id="tableBody"></tbody>
          </table>
          <div id="emptyState" class="empty-state" style="display:none">
            <div class="empty-icon">📭</div>
            <p>No transactions found. Add your first entry above.</p>
          </div>
        </div>
        <div class="pagination">
          <span id="paginationInfo"></span>
          <div class="pagination-btns" id="paginationBtns"></div>
        </div>
      </div>
    </main>

    ${renderModalHTML()}

    <!-- Confirm Delete Modal -->
    <div class="modal-overlay" id="confirmOverlay">
      <div class="modal confirm-modal">
        <div class="modal-icon">🗑️</div>
        <h3>Delete Transaction?</h3>
        <p>This action cannot be undone. The record will be permanently removed.</p>
        <div class="modal-actions">
          <button class="btn btn-ghost" id="cancelDeleteBtn">Cancel</button>
          <button class="btn btn-danger" id="confirmDeleteBtn">Delete</button>
        </div>
      </div>
    </div>

    ${renderSettingsDrawer()}

    <!-- Help overlay -->
    <div class="modal-overlay" id="helpOverlay">
      <div class="modal" style="max-width:400px">
        <button class="close-btn" id="closeHelpBtn">✕</button>
        <div class="modal-title">Keyboard Shortcuts</div>
        <table style="width:100%;border-collapse:collapse">
          <tbody>
            ${[
              ['⌘/Ctrl + E', 'Add Expense'],
              ['⌘/Ctrl + I', 'Add Income'],
              ['⌘/Ctrl + ,', 'Open Settings'],
              ['⌘/Ctrl + /', 'Focus Search'],
              ['?', 'Show this help'],
              ['Esc', 'Close any modal'],
            ].map(([k, d]) => `
              <tr>
                <td style="padding:8px 0;border-bottom:1px solid var(--border2)">
                  <code style="background:var(--surface2);border-radius:4px;padding:2px 7px;font-family:'Space Mono',monospace;font-size:11px">${k}</code>
                </td>
                <td style="padding:8px 0 8px 14px;border-bottom:1px solid var(--border2);font-size:13px;color:var(--muted)">${d}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// ── Bind events ──
function bindEvents(): void {
  // Header buttons
  document.getElementById('addExpenseBtn')!.addEventListener('click', () => openModal(null));
  document.getElementById('addIncomeBtn')!.addEventListener('click', () => {
    openModal(null);
    // Switch to income tab after modal opens
    setTimeout(() => document.getElementById('typeIncome')?.click(), 50);
  });
  document.getElementById('exportBtn')!.addEventListener('click', exportCSV);
  document.getElementById('settingsBtn')!.addEventListener('click', openSettings);

  // Type filter tabs
  document.getElementById('typeFilterBar')!.addEventListener('click', e => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-tf]');
    if (!btn) return;
    document.querySelectorAll('#typeFilterBar .tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    setFilterType(btn.dataset.tf as 'all' | 'expense' | 'income');
    renderTable(id => openModal(id), id => openConfirm(id));
  });

  // Modal
  document.getElementById('modalOverlay')!.addEventListener('click', e => {
    if ((e.target as HTMLElement).id === 'modalOverlay') closeModal();
  });
  document.getElementById('closeModalBtn')!.addEventListener('click', closeModal);
  document.getElementById('cancelModalBtn')!.addEventListener('click', closeModal);
  document.getElementById('saveExpenseBtn')!.addEventListener('click', () => saveExpense(renderAll));

  // Income/Expense type toggle
  document.getElementById('typeExpense')!.addEventListener('click', () => {
    document.getElementById('typeExpense')!.className = 'type-toggle-btn active-expense';
    document.getElementById('typeIncome')!.className = 'type-toggle-btn';
    // Trigger update via re-import
    import('./components/transactionModal').then(m => (m as typeof import('./components/transactionModal') & { updateModalType?: (t: string) => void }).updateModalType?.('expense'));
    const ev = new CustomEvent('type-change', { detail: 'expense' });
    document.dispatchEvent(ev);
  });
  document.getElementById('typeIncome')!.addEventListener('click', () => {
    document.getElementById('typeIncome')!.className = 'type-toggle-btn active-income';
    document.getElementById('typeExpense')!.className = 'type-toggle-btn';
    const ev = new CustomEvent('type-change', { detail: 'income' });
    document.dispatchEvent(ev);
  });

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
    toast('Transaction deleted.', '🗑️');
  });

  // Settings
  bindSettingsDrawer(renderAll);

  // Search & filters
  document.getElementById('searchInput')!.addEventListener('input', () => renderTable(id => openModal(id), id => openConfirm(id)));
  document.getElementById('filterCategory')!.addEventListener('change', () => renderTable(id => openModal(id), id => openConfirm(id)));
  document.getElementById('filterMonth')!.addEventListener('change', () => renderTable(id => openModal(id), id => openConfirm(id)));
  document.getElementById('sortBy')!.addEventListener('change', () => renderTable(id => openModal(id), id => openConfirm(id)));

  // Help
  document.getElementById('closeHelpBtn')!.addEventListener('click', () => document.getElementById('helpOverlay')!.classList.remove('open'));
  document.getElementById('helpOverlay')!.addEventListener('click', e => {
    if ((e.target as HTMLElement).id === 'helpOverlay') document.getElementById('helpOverlay')!.classList.remove('open');
  });

  // Keyboard
  document.addEventListener('keydown', e => {
    const mod = e.metaKey || e.ctrlKey;
    if (e.key === 'Escape') { closeModal(); closeConfirm(); closeSettings(); document.getElementById('helpOverlay')!.classList.remove('open'); }
    if (mod && e.key === 'e') { e.preventDefault(); openModal(null); }
    if (mod && e.key === 'i') { e.preventDefault(); openModal(null); setTimeout(() => document.getElementById('typeIncome')?.click(), 50); }
    if (mod && e.key === ',') { e.preventDefault(); openSettings(); }
    if (mod && e.key === '/') { e.preventDefault(); (document.getElementById('searchInput') as HTMLInputElement)?.focus(); }
    if (e.key === '?' && !mod && (e.target as HTMLElement).tagName !== 'INPUT') {
      document.getElementById('helpOverlay')!.classList.add('open');
    }
  });
}

// ── Bootstrap ──
buildShell();
bindEvents();
renderAll();

// ── Type toggle helper for modal ──
// We re-export updateModalType so the click handlers above can reach it
export { openModal };
