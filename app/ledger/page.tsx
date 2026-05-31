import { LedgerApp } from '@/components/ledger/ledger-app';
import { getTransactions, getCategories, getHoldingsWithNav, getPaymentMethods, getCategoryGroups } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function LedgerPage() {
  const [transactions, categories, holdings, paymentMethods, categoryGroups] = await Promise.all([
    getTransactions(), getCategories(), getHoldingsWithNav(), getPaymentMethods(), getCategoryGroups(),
  ]);
  return (
    <LedgerApp
      transactions={transactions}
      categories={categories}
      holdings={holdings}
      paymentMethods={paymentMethods}
      categoryGroups={categoryGroups}
    />
  );
}
