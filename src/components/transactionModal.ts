import type { Transaction } from '../types';
import { CATEGORIES, EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../categories';
import { uid, todayStr } from '../formatters';
import { transactions, persistTransactions } from '../state';
import { toast } from './toast';
import { checkBudgetAlert } from './budgetBars';
import type { Settings } from '../types';

let currentType: 'expense' | 'income' = 'expense';
let settingsRef: Settings;

export function initTransactionModal(settings: Settings): void {
  settingsRef = settings;
}

function updateModalType(type: 'expense' | 'income'): void {
  currentType = type;
  const expBtn = document.getElementById('typeExpense')!;
  const incBtn = document.getElementById('typeIncome')!;
  expBtn.className = 'type-toggle-btn' + (type === 'expense' ? ' active-expense' : '');
  incBtn.className = 'type-toggle-btn' + (type === 'income' ? ' active-income' : '');

  const catSel = document.getElementById('fCategory') as HTMLSelectElement;
  const cats = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  catSel.innerHTML = cats.map(c => {
    const meta = type === 'expense'
      ? CATEGORIES[c]
      : { emoji: '💰' };
    return `<option value="${c}">${meta?.emoji || '💰'} ${c}</option>`;
  }).join('');

  const methodRow = document.getElementById('methodRow')!;
  methodRow.style.display = type === 'income' ? 'none' : '';
}

export function openModal(id: string | null = null): void {
  document.getElementById('editId')!.setAttribute('value', '');
  (document.getElementById('fAmount') as HTMLInputElement).value = '';
  (document.getElementById('fDate') as HTMLInputElement).value = todayStr();
  (document.getElementById('fDesc') as HTMLInputElement).value = '';
  (document.getElementById('fNote') as HTMLInputElement).value = '';
  (document.getElementById('fRecurring') as HTMLInputElement).checked = false;
  document.getElementById('modalTitle')!.textContent = 'Add Transaction';

  updateModalType('expense');

  if (id) {
    const e = transactions.find(x => x.id === id);
    if (e) {
      document.getElementById('editId')!.setAttribute('value', e.id);
      (document.getElementById('fAmount') as HTMLInputElement).value = String(e.amount);
      (document.getElementById('fDate') as HTMLInputElement).value = e.date;
      (document.getElementById('fDesc') as HTMLInputElement).value = e.description;
      (document.getElementById('fNote') as HTMLInputElement).value = e.note || '';
      (document.getElementById('fRecurring') as HTMLInputElement).checked = !!e.isRecurring;
      updateModalType(e.type);
      (document.getElementById('fCategory') as HTMLSelectElement).value = e.category;
      (document.getElementById('fMethod') as HTMLSelectElement).value = e.method;
      document.getElementById('modalTitle')!.textContent = 'Edit Transaction';
    }
  }

  document.getElementById('modalOverlay')!.classList.add('open');
  setTimeout(() => (document.getElementById('fAmount') as HTMLInputElement).focus(), 100);
}

export function closeModal(): void {
  document.getElementById('modalOverlay')!.classList.remove('open');
}

export function saveExpense(onSaved: () => void): void {
  const amount = parseFloat((document.getElementById('fAmount') as HTMLInputElement).value);
  const date = (document.getElementById('fDate') as HTMLInputElement).value;
  const description = (document.getElementById('fDesc') as HTMLInputElement).value.trim();
  const category = (document.getElementById('fCategory') as HTMLSelectElement).value;
  const method = (document.getElementById('fMethod') as HTMLSelectElement).value as Transaction['method'];
  const note = (document.getElementById('fNote') as HTMLInputElement).value.trim();
  const isRecurring = (document.getElementById('fRecurring') as HTMLInputElement).checked;

  if (!amount || amount <= 0) { toast('Enter a valid amount.', '⚠️'); return; }
  if (!date) { toast('Pick a date.', '⚠️'); return; }
  if (!description) { toast('Add a description.', '⚠️'); return; }

  const editId = document.getElementById('editId')!.getAttribute('value');

  if (editId) {
    const idx = transactions.findIndex(e => e.id === editId);
    if (idx > -1) {
      transactions[idx] = { ...transactions[idx], amount, date, description, category, method, note, isRecurring, type: currentType };
      toast('Transaction updated.', '✏️');
    }
  } else {
    const newTx: Transaction = { id: uid(), type: currentType, amount, date, description, category, method, note, isRecurring };
    transactions.push(newTx);
    toast(currentType === 'income' ? 'Income recorded!' : 'Expense added!', currentType === 'income' ? '💰' : '✅');
    if (currentType === 'expense') {
      checkBudgetAlert(category, settingsRef);
    }
  }

  persistTransactions();
  closeModal();
  onSaved();
}

export function renderModalHTML(): string {
  return `
    <div class="modal-overlay" id="modalOverlay">
      <div class="modal">
        <button class="close-btn" id="closeModalBtn">✕</button>
        <div class="modal-title" id="modalTitle">Add Transaction</div>
        <input type="hidden" id="editId"/>

        <div class="type-toggle">
          <button class="type-toggle-btn active-expense" id="typeExpense">↑ Expense</button>
          <button class="type-toggle-btn" id="typeIncome">↓ Income</button>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Amount (₹)</label>
            <input class="form-input" type="number" id="fAmount" placeholder="0.00" step="0.01" min="0"/>
          </div>
          <div class="form-group">
            <label class="form-label">Date</label>
            <input class="form-input" type="date" id="fDate"/>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Description</label>
          <input class="form-input" type="text" id="fDesc" placeholder="e.g. Zomato order, salary credit…"/>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Category</label>
            <select class="form-input" id="fCategory"></select>
          </div>
          <div class="form-group" id="methodRow">
            <label class="form-label">Payment Method</label>
            <select class="form-input" id="fMethod">
              <option value="UPI">UPI</option>
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
              <option value="Net Banking">Net Banking</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Note (optional)</label>
          <input class="form-input" type="text" id="fNote" placeholder="Any additional detail…"/>
        </div>
        <div class="form-group" style="display:flex;align-items:center;gap:10px;margin-top:-4px">
          <input type="checkbox" id="fRecurring" style="width:14px;height:14px;accent-color:var(--accent);cursor:pointer"/>
          <label for="fRecurring" style="font-size:12px;color:var(--muted);cursor:pointer;font-weight:600">Recurring transaction</label>
        </div>
        <div class="modal-actions">
          <button class="btn btn-ghost" id="cancelModalBtn">Cancel</button>
          <button class="btn btn-primary" id="saveExpenseBtn">Save</button>
        </div>
      </div>
    </div>
  `;
}
