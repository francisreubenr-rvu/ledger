import { test, expect } from '@playwright/test';

/**
 * E2E smoke tests for the Ledger app.
 *
 * These tests verify the primary user flow: login, viewing the ledger,
 * adding/removing transactions, and navigating settings.
 *
 * Prerequisites:
 *   - The app must be running at http://localhost:3000
 *   - Test credentials must be set in .env.local as E2E_TEST_EMAIL and E2E_TEST_PASSWORD
 *   - The test user must exist in the Supabase auth system
 *
 * To run locally:
 *   npx playwright test
 */
test.describe('Ledger E2E', () => {
  test('primary user flow: login, view, add transaction, delete', async ({ page }) => {
    // Skip if test credentials not configured
    const email = process.env.E2E_TEST_EMAIL ?? '';
    const password = process.env.E2E_TEST_PASSWORD ?? '';
    test.skip(!email || !password, 'E2E_TEST_EMAIL / E2E_TEST_PASSWORD not set');

    // 1. Navigate to the app
    await page.goto('/');
    await expect(page).toHaveTitle(/Ledger|Fox/);

    // 2. Sign in (redirect to Supabase Auth UI or custom login page)
    // If a "Sign in" button or login form exists, fill it
    const loginBtn = page.locator('button:has-text("Sign in"), a:has-text("Sign in"), button:has-text("Login"), a:has-text("Login")');
    if (await loginBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await loginBtn.click();
    }

    // Fill in credentials (handles both Supabase Auth UI and custom forms)
    const emailInput = page.locator('input[type="email"], input[name="email"]');
    if (await emailInput.isVisible({ timeout: 3000 }).catch(() => false)) {
      await emailInput.fill(email);
      const passwordInput = page.locator('input[type="password"], input[name="password"]');
      await passwordInput.fill(password);
      const submitBtn = page.locator('button[type="submit"], button:has-text("Sign in"), button:has-text("Continue")');
      await submitBtn.click();
    }

    // 3. Wait for the ledger page to load
    await page.waitForURL('**/ledger', { timeout: 15000 });
    await expect(page).toHaveURL(/\/ledger/);

    // Verify the ledger table or dashboard is visible
    const ledgerContent = page.locator('table, [data-testid="ledger-table"], .paper-sheet');
    await expect(ledgerContent.first()).toBeVisible({ timeout: 10000 });

    // 4. Click "Add Expense" or similar button
    const addBtn = page.locator(
      'button:has-text("Add Expense"), button:has-text("Add Transaction"), button:has-text("Add"), a:has-text("Add Expense")',
    );
    await expect(addBtn.first()).toBeVisible({ timeout: 5000 });
    await addBtn.first().click();

    // 5. Fill and submit transaction form
    const dialog = page.locator('[role="dialog"], [role="presentation"], dialog');
    await expect(dialog).toBeVisible({ timeout: 5000 });

    // Fill description
    const descInput = dialog.locator('input[name="description"], input[placeholder*="description"], input[placeholder*="Description"]');
    await descInput.fill('E2E test transaction');

    // Fill amount
    const amountInput = dialog.locator('input[name="amount"], input[placeholder*="amount"], input[placeholder*="Amount"], input[type="number"]');
    await amountInput.fill('500');

    // Choose expense type
    const typeSelect = dialog.locator('select[name="type"], [role="tab"]:has-text("Expense")');
    if (await typeSelect.isVisible().catch(() => false)) {
      await typeSelect.click();
      // If it's a select, choose 'expense'
      if (await typeSelect.evaluate(el => el.tagName.toLowerCase() === 'select').catch(() => false)) {
        await typeSelect.selectOption('expense');
      }
    }

    // Submit the form
    const saveBtn = dialog.locator('button[type="submit"], button:has-text("Save"), button:has-text("Add")');
    await saveBtn.click();

    // 6. Verify the transaction appears in the list
    await expect(page.locator('text=E2E test transaction')).toBeVisible({ timeout: 10000 });

    // 7. Delete the transaction
    const deleteBtn = page.locator(`tr:has-text("E2E test transaction") button, [data-testid="delete-"]`).first();
    if (await deleteBtn.isVisible().catch(() => false)) {
      await deleteBtn.click();
      // Confirm deletion if a confirmation dialog appears
      const confirmBtn = page.locator('[role="dialog"] button:has-text("Delete"), [role="dialog"] button:has-text("Confirm"), button:has-text("Yes")');
      if (await confirmBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await confirmBtn.click();
      }
      // 8. Verify it's gone
      await expect(page.locator('text=E2E test transaction')).not.toBeVisible({ timeout: 10000 });
    }
  });

  test('navigation links are present', async ({ page }) => {
    // Verify main navigation elements exist
    await page.goto('/');
    const links = page.locator('a, nav a');
    const linkCount = await links.count();
    expect(linkCount).toBeGreaterThan(0);
  });

  test('page layout renders without crash', async ({ page }) => {
    // Smoke test: verify the app loads and renders basic elements
    await page.goto('/');
    // The page should not show an error banner
    const errorElements = page.locator('text=Application error, text=500, text=Internal Server Error');
    await expect(errorElements).not.toBeVisible({ timeout: 5000 });
  });
});
