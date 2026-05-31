import { createClient } from '@/lib/supabase/server';
import { DEFAULT_CATEGORIES } from '@/lib/categories';
import type { Transaction, Category, PaymentMethod, CategoryGroup } from '@/types';

export async function getUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

export async function getTransactions(): Promise<Transaction[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('transactions')
    .select('id,type,amount,date,description,category,method,note,source')
    .order('date', { ascending: false });
  if (error) throw error;
  return ((data ?? []) as Transaction[]).map((t) => ({ ...t, amount: Number(t.amount) }));
}

export async function getCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data } = await supabase.from('categories').select('name,color,emoji,kind');
  return data && data.length ? (data as Category[]) : DEFAULT_CATEGORIES;
}

export async function getPaymentMethods(): Promise<PaymentMethod[]> {
  const supabase = await createClient();
  const { data } = await supabase.from('payment_methods').select('id,name,icon').order('name');
  return (data ?? []) as PaymentMethod[];
}

export async function getCategoryGroups(): Promise<CategoryGroup[]> {
  const supabase = await createClient();
  const { data } = await supabase.from('category_groups').select('id,name,categories,color,emoji').order('name');
  return (data ?? []) as CategoryGroup[];
}

export interface Holding { id: string; scheme_code: string; scheme_name: string; units: number; invested: number; }

/** Holdings joined with live AMFI NAV → current value + return. */
export async function getHoldingsWithNav(): Promise<Array<Holding & { nav: number | null; navDate: string | null; value: number; gain: number }>> {
  const supabase = await createClient();
  const { data } = await supabase.from('holdings').select('id,scheme_code,scheme_name,units,invested');
  const holdings = (data ?? []) as Holding[];
  if (!holdings.length) return [];
  let navMap: Record<string, { nav: number; date: string }> = {};
  try {
    const { getNavs } = await import('./nav');
    navMap = await getNavs(holdings.map((h) => h.scheme_code));
  } catch { /* NAV feed down → show holdings without live value */ }
  return holdings.map((h) => {
    const rec = navMap[h.scheme_code];
    const nav = rec?.nav ?? null;
    const value = nav != null ? nav * Number(h.units) : 0;
    return { ...h, units: Number(h.units), invested: Number(h.invested), nav, navDate: rec?.date ?? null, value, gain: value - Number(h.invested) };
  });
}
