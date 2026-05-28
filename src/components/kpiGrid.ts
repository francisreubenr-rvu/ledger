import type { Transaction, Settings } from '../types';
import { fmtINR, fmtPct, monthKey, todayStr } from '../formatters';
import { totalExpenses, totalIncome, netCashFlow, savingsRate as calcSavingsRate, split5030 } from '../metrics';

// SVG icons (Lucide-style, inline)
const iconTip = (label: string) =>
  `<span class="tip" data-tip="${label}" style="margin-left:3px;opacity:0.5;font-size:10px">?</span>`;

export function renderFlowBar(transactions: Transaction[], settings: Settings): void {
  const thisMo  = monthKey(todayStr());
  const moTxs   = transactions.filter(t => monthKey(t.date) === thisMo);
  const income   = totalIncome(moTxs) || settings.monthlyIncome;
  const expenses = totalExpenses(moTxs);
  const cf       = netCashFlow(moTxs);
  const savRate  = calcSavingsRate(moTxs, settings);
  const split    = split5030(moTxs, settings);
  const splitTotal = split.total || 1;

  const cfPos    = cf >= 0;
  const rateGood = savRate >= settings.savingsGoal;
  const rateMid  = savRate >= settings.savingsGoal * 0.6;

  const rateColor = rateGood ? 'green' : rateMid ? 'accent' : 'red';
  const cfColor   = cfPos ? 'green' : 'red';

  const needsPct  = (split.needs   / splitTotal * 100).toFixed(0);
  const wantsPct  = (split.wants   / splitTotal * 100).toFixed(0);
  const savPct    = (split.savings / splitTotal * 100).toFixed(0);

  document.getElementById('flowBar')!.innerHTML = `
    <div class="flow-item">
      <div class="flow-label">
        Income
        ${iconTip('Monthly income. Set in settings.')}
      </div>
      <div class="flow-value"><span class="currency">₹</span>${fmtINR(income)}</div>
      <div class="flow-sub">${settings.monthlyIncome > 0 && totalIncome(moTxs) === 0 ? 'from settings' : `${moTxs.filter(t => t.type === 'income').length} credits`}</div>
    </div>

    <div class="flow-arrow">→</div>

    <div class="flow-item">
      <div class="flow-label">
        Spent this month
      </div>
      <div class="flow-value"><span class="currency">₹</span>${fmtINR(expenses)}</div>
      <div class="flow-sub">${moTxs.filter(t => t.type === 'expense').length} transactions</div>
    </div>

    <div class="flow-arrow">→</div>

    <div class="flow-item">
      <div class="flow-label">
        Saved
        ${iconTip('George Clason: pay yourself first. Morgan Housel: savings rate matters more than investment returns.')}
      </div>
      <div class="flow-value ${cfColor}"><span class="currency" style="color:inherit;opacity:0.7">₹</span>${fmtINR(Math.abs(cf))}</div>
      <div class="flow-sub ${cfColor}">${cfPos ? '↑ surplus' : '↓ deficit'}</div>
    </div>

    <div class="flow-arrow">→</div>

    <div class="flow-item">
      <div class="flow-label">
        Savings rate
        ${iconTip('Target: ${settings.savingsGoal}%. Your most powerful financial lever.')}
      </div>
      <div class="flow-value ${rateColor}" style="font-size:28px">${fmtPct(savRate)}</div>
      <div class="flow-sub ${rateColor}">${rateGood ? `✓ target ${settings.savingsGoal}%` : `target ${settings.savingsGoal}%`}</div>
    </div>

    <div class="flow-arrow">·</div>

    <div class="flow-item" style="flex:1.4">
      <div class="flow-label">50 / 30 / 20 ${iconTip('Elizabeth Warren: 50% needs, 30% wants, 20% savings.')}</div>
      <div class="split-bars" style="margin-top:6px">
        <div class="split-row">
          <span class="split-label">Needs</span>
          <div class="split-bar-outer"><div class="split-bar-inner" style="width:${Math.min(+needsPct,100)}%;background:oklch(65% 0.14 245)"></div></div>
          <span class="split-pct" style="color:${+needsPct<=55?'var(--green)':'var(--red)'}">${needsPct}%</span>
          <span class="split-target">/ 50</span>
        </div>
        <div class="split-row">
          <span class="split-label">Wants</span>
          <div class="split-bar-outer"><div class="split-bar-inner" style="width:${Math.min(+wantsPct,100)}%;background:oklch(62% 0.16 340)"></div></div>
          <span class="split-pct" style="color:${+wantsPct<=35?'var(--green)':'var(--red)'}">${wantsPct}%</span>
          <span class="split-target">/ 30</span>
        </div>
        <div class="split-row">
          <span class="split-label">Saving</span>
          <div class="split-bar-outer"><div class="split-bar-inner" style="width:${Math.min(+savPct,100)}%;background:var(--green)"></div></div>
          <span class="split-pct" style="color:${+savPct>=15?'var(--green)':'var(--muted)'}">${savPct}%</span>
          <span class="split-target">/ 20</span>
        </div>
      </div>
    </div>
  `;
}
