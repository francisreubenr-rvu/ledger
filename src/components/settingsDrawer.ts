import { CATEGORIES, EXPENSE_CATEGORIES } from '../categories';
import { settings, persistSettings } from '../state';
import { toast } from './toast';

export function openSettings(): void {
  document.getElementById('settingsDrawer')!.classList.add('open');
}
export function closeSettings(): void {
  document.getElementById('settingsDrawer')!.classList.remove('open');
}

function getCatTypeColor(type: string): string {
  return type === 'need' ? '#6366f1' : type === 'want' ? '#ec4899' : '#10b981';
}

export function renderSettingsDrawer(): string {
  return `
    <div class="drawer-overlay" id="settingsDrawer">
      <div class="drawer">
        <button class="close-btn" id="closeSettingsBtn" style="position:static;margin-bottom:16px;display:block;margin-left:auto">✕</button>
        <div class="drawer-title">⚙ Settings</div>

        <div class="drawer-section">
          <div class="drawer-section-title">Income & Savings Goal</div>
          <div class="drawer-row">
            <label>Monthly Income (₹)</label>
            <input class="form-input" type="number" id="setIncome" value="${settings.monthlyIncome}" placeholder="0"/>
          </div>
          <div class="drawer-row">
            <label>Savings Goal (%)</label>
            <input class="form-input" type="number" id="setSavingsGoal" value="${settings.savingsGoal}" min="0" max="100"/>
          </div>
        </div>

        <div class="drawer-section">
          <div class="drawer-section-title">Conscious Spending Plan Targets (%)</div>
          <div class="drawer-row"><label>Fixed Costs %</label><input class="form-input" type="number" id="cspFixed" value="${settings.cspTargets.fixedCosts}" min="0" max="100"/></div>
          <div class="drawer-row"><label>Investments %</label><input class="form-input" type="number" id="cspInvest" value="${settings.cspTargets.investments}" min="0" max="100"/></div>
          <div class="drawer-row"><label>Savings %</label><input class="form-input" type="number" id="cspSavings" value="${settings.cspTargets.savings}" min="0" max="100"/></div>
          <div class="drawer-row"><label>Guilt-Free %</label><input class="form-input" type="number" id="cspGuilt" value="${settings.cspTargets.guiltFree}" min="0" max="100"/></div>
        </div>

        <div class="drawer-section">
          <div class="drawer-section-title">Monthly Budgets per Category (₹)</div>
          ${EXPENSE_CATEGORIES.map(cat => {
            const meta = CATEGORIES[cat];
            const budget = settings.budgets[cat] || 0;
            return `
              <div class="drawer-row">
                <label>${meta?.emoji || ''} ${cat}</label>
                <input class="form-input" type="number" data-budget="${cat}" value="${budget}" placeholder="0" min="0"/>
              </div>
            `;
          }).join('')}
        </div>

        <div class="drawer-section">
          <div class="drawer-section-title">Category Types (50/30/20)</div>
          ${EXPENSE_CATEGORIES.map(cat => {
            const meta = CATEGORIES[cat];
            const cur = settings.categoryType[cat] || meta.defaultType;
            return `
              <div class="drawer-row">
                <label>${meta?.emoji || ''} ${cat}</label>
                <select class="form-input" data-cattype="${cat}" style="width:110px;font-size:12px;padding:6px 8px">
                  <option value="need" ${cur === 'need' ? 'selected' : ''}>Need</option>
                  <option value="want" ${cur === 'want' ? 'selected' : ''}>Want</option>
                  <option value="saving" ${cur === 'saving' ? 'selected' : ''}>Saving</option>
                </select>
              </div>
            `;
          }).join('')}
        </div>

        <div class="drawer-section">
          <div class="drawer-section-title">Category Buckets (CSP)</div>
          ${EXPENSE_CATEGORIES.map(cat => {
            const meta = CATEGORIES[cat];
            const cur = settings.categoryBucket[cat] || meta.defaultBucket;
            return `
              <div class="drawer-row">
                <label>${meta?.emoji || ''} ${cat}</label>
                <select class="form-input" data-catbucket="${cat}" style="width:110px;font-size:12px;padding:6px 8px">
                  <option value="fixed"      ${cur === 'fixed'      ? 'selected' : ''}>Fixed</option>
                  <option value="investment" ${cur === 'investment' ? 'selected' : ''}>Investment</option>
                  <option value="savings"    ${cur === 'savings'    ? 'selected' : ''}>Savings</option>
                  <option value="guilt-free" ${cur === 'guilt-free' ? 'selected' : ''}>Guilt-Free</option>
                </select>
              </div>
            `;
          }).join('')}
        </div>

        <button class="btn btn-primary" id="saveSettingsBtn" style="width:100%;justify-content:center;margin-top:8px">Save Settings</button>
      </div>
    </div>
  `;
}

export function bindSettingsDrawer(onSaved: () => void): void {
  document.getElementById('closeSettingsBtn')!.addEventListener('click', closeSettings);
  document.getElementById('settingsDrawer')!.addEventListener('click', e => {
    if ((e.target as HTMLElement).id === 'settingsDrawer') closeSettings();
  });
  document.getElementById('saveSettingsBtn')!.addEventListener('click', () => {
    settings.monthlyIncome = parseFloat((document.getElementById('setIncome') as HTMLInputElement).value) || 0;
    settings.savingsGoal = parseFloat((document.getElementById('setSavingsGoal') as HTMLInputElement).value) || 20;
    settings.cspTargets.fixedCosts = parseFloat((document.getElementById('cspFixed') as HTMLInputElement).value) || 50;
    settings.cspTargets.investments = parseFloat((document.getElementById('cspInvest') as HTMLInputElement).value) || 20;
    settings.cspTargets.savings = parseFloat((document.getElementById('cspSavings') as HTMLInputElement).value) || 10;
    settings.cspTargets.guiltFree = parseFloat((document.getElementById('cspGuilt') as HTMLInputElement).value) || 20;

    document.querySelectorAll<HTMLInputElement>('[data-budget]').forEach(el => {
      settings.budgets[el.dataset.budget!] = parseFloat(el.value) || 0;
    });
    document.querySelectorAll<HTMLSelectElement>('[data-cattype]').forEach(el => {
      settings.categoryType[el.dataset.cattype!] = el.value as 'need' | 'want' | 'saving';
    });
    document.querySelectorAll<HTMLSelectElement>('[data-catbucket]').forEach(el => {
      settings.categoryBucket[el.dataset.catbucket!] = el.value as 'fixed' | 'investment' | 'savings' | 'guilt-free';
    });

    persistSettings();
    toast('Settings saved.', '⚙');
    closeSettings();
    onSaved();
  });
}

// Suppress unused import warning
void getCatTypeColor;
