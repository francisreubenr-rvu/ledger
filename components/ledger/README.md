# Ledger Components

Decomposed from the monolithic `ledger-app.tsx` into focused sub-components.
`LedgerApp` (`ledger-app.tsx`) is the orchestration layer — it manages all state
and passes props down to the six extracted components.

---

## `Masthead` (`./Masthead.tsx`)

Sticky header with the app title ("Ledger"), desktop month navigation, and
action buttons (Import, Export, Add Income/Expense, Sign Out).

**Props:** `view`, `allMonths`, `idx`, `onPrev`, `onNext`, `onImport`, `onAdd`,
`onSignOut`, `transactions`, `monthLabel`

**Parent:** `LedgerApp`

---

## `HeroMetrics` (`./HeroMetrics.tsx`)

Hero section showing the primary savings-rate or net-flow metric, the
month-over-month badge, and the Income / Spent / Net / Transfers strip.

Has three branches: savings rate (when income exists), net flow (transactions
but no income), or a dash (no transactions this month).

**Props:** `income`, `spent`, `transfers`, `net`, `rate`, `mom`, `hasTransactions`

**Parent:** `LedgerApp`

---

## `LedgerTable` (`./LedgerTable.tsx`)

The transaction ledger panel — search bar, category/sort/type filters,
transaction table with inline edit/delete actions, and pagination.

**Props:** `cats`, `allCats`, `q`, `onSearchChange`, `cat`, `onCatChange`,
`filter`, `onFilterChange`, `sort`, `onSortChange`, `filtered`, `paged`,
`page`, `onPageChange`, `totalPages`, `pg`, `onEdit`, `onDelete`

**Parent:** `LedgerApp`

---

## `InsightsPanel` (`./InsightsPanel.tsx`)

Sidebar panel with category spending breakdown (bar + percentage), the
`SavingsTrend` line chart, the `IncomeVsSpend` bar chart (both from
`charts.tsx`), and the `Investments` component.

**Props:** `breakdown`, `summaries`, `holdings`

**Parent:** `LedgerApp`

---

## `DeleteConfirmDialog` (`./DeleteConfirmDialog.tsx`)

Overlay modal asking the user to confirm transaction deletion. Renders nothing
when `open` is `false`.

**Props:** `open`, `onConfirm`, `onCancel`, `pending`

**Parent:** `LedgerApp`

---

## `ExportButton` (`./ExportButton.tsx`)

Self-contained button that serialises all transactions to CSV and triggers a
download when clicked.

**Props:** `transactions`

**Parent:** `Masthead` (rendered inside the header button row)
