'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';
import type { Transaction } from '@/types';
import seed from '@/scripts/generate-seed';
import { z, ZodError } from 'zod';
import { TxnInputSchema, BulkImportSchema, HoldingInputSchema } from '@/lib/validation';
import { logAudit } from '@/lib/audit';

async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not signed in.');
  return { supabase, user };
}

type TxnInput = Omit<Transaction, 'id' | 'user_id'> & { id?: string };

export async function saveTransaction(input: TxnInput) {
  let parsed: any;
  try {
    parsed = TxnInputSchema.parse(input);
  } catch (err) {
    if (err instanceof ZodError) {
      throw new Error(`Validation failed: ${err.issues.map(i => i.message).join(', ')}`);
    }
    throw err;
  }
  const { supabase, user } = await requireUser();
  const row = {
    user_id: user.id,
    type: parsed.type,
    amount: parsed.amount,
    date: parsed.date,
    description: parsed.description,
    category: parsed.category,
    method: parsed.method,
    note: parsed.note ?? null,
    source: parsed.source ?? 'manual',
  };
  const res = parsed.id
    ? await supabase.from('transactions').update(row).eq('id', parsed.id)
    : await supabase.from('transactions').insert(row);
  if (res.error) throw new Error(res.error.message);
  revalidatePath('/ledger');

  // Audit log
  logAudit({
    action: parsed.id ? 'update' : 'insert',
    table: 'transactions',
    recordId: parsed.id ?? undefined,
    newValues: row,
  });
}

export async function deleteTransaction(id: string) {
  let parsedId: string;
  try {
    parsedId = z.string().uuid().parse(id);
  } catch (err) {
    if (err instanceof ZodError) {
      throw new Error(`Validation failed: ${err.issues.map(i => i.message).join(', ')}`);
    }
    throw err;
  }
  const { supabase } = await requireUser();
  // Fetch record first for audit trail
  const { data: oldRecord } = await supabase.from('transactions').select('*').eq('id', parsedId).single();
  const { error } = await supabase.from('transactions').delete().eq('id', parsedId);
  if (error) throw new Error(error.message);
  revalidatePath('/ledger');

  // Audit log
  logAudit({
    action: 'delete',
    table: 'transactions',
    recordId: parsedId,
    oldValues: oldRecord ?? undefined,
  });
}

/** Bulk upsert (import review commit). Idempotent via (user_id, dedup_key). */
export async function importTransactions(rows: TxnInput[]) {
  let parsedRows: any[];
  try {
    const parsed = BulkImportSchema.parse({ rows });
    parsedRows = parsed.rows;
  } catch (err) {
    if (err instanceof ZodError) {
      throw new Error(`Validation failed: ${err.issues.map(i => i.message).join(', ')}`);
    }
    throw err;
  }
  const { supabase, user } = await requireUser();

  const { allowed } = await checkRateLimit(user.id, 'auth');
  if (!allowed) throw new Error('Too many requests. Please wait a moment and try again.');
  const payload = parsedRows.map((t: any) => ({
    user_id: user.id,
    type: t.type, amount: t.amount, date: t.date,
    description: t.description, category: t.category, method: t.method,
    note: t.note ?? null, source: 'import' as const,
    dedup_key: t.dedup_key ?? `${t.date}|${t.amount}|${(t.note ?? t.description).slice(0, 40)}`,
  }));
  const { error, count } = await supabase
    .from('transactions')
    .upsert(payload, { onConflict: 'user_id,dedup_key', ignoreDuplicates: true, count: 'exact' });
  if (error) throw new Error(error.message);
  revalidatePath('/ledger');

  // Audit log — single entry with row count
  logAudit({
    action: 'insert',
    table: 'transactions',
    newValues: { count: payload.length },
  });

  return { added: count ?? 0, total: payload.length };
}

/** One-time migration: seed the committed, pre-segregated 430-row statement. */
export async function migrateSeed() {
  const { supabase, user } = await requireUser();

  const { allowed } = await checkRateLimit(user.id, 'auth');
  if (!allowed) throw new Error('Too many requests. Please wait a moment and try again.');
  const rows = (seed as unknown as Array<Transaction & { dedup_key?: string }>).map((t) => ({
    user_id: user.id,
    type: t.type, amount: t.amount, date: t.date,
    description: t.description, category: t.category, method: t.method,
    note: t.note ?? null, source: 'seed' as const,
    dedup_key: t.id ?? `${t.date}|${t.amount}|${(t.note ?? t.description).slice(0, 40)}`,
  }));
  const { error, count } = await supabase
    .from('transactions')
    .upsert(rows, { onConflict: 'user_id,dedup_key', ignoreDuplicates: true, count: 'exact' });
  if (error) throw new Error(error.message);
  revalidatePath('/ledger');
  return { added: count ?? 0, total: rows.length };
}

// ── Mutual-fund holdings (Phase 4) ──────────────────────────────────
export async function addHolding(input: { scheme_code: string; scheme_name: string; units: number; invested: number }) {
  let parsed: any;
  try {
    parsed = HoldingInputSchema.parse(input);
  } catch (err) {
    if (err instanceof ZodError) {
      throw new Error(`Validation failed: ${err.issues.map(i => i.message).join(', ')}`);
    }
    throw err;
  }
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from('holdings').upsert(
    { user_id: user.id, scheme_code: parsed.scheme_code, scheme_name: parsed.scheme_name, units: parsed.units, invested: parsed.invested },
    { onConflict: 'user_id,scheme_code' },
  );
  if (error) throw new Error(error.message);
  revalidatePath('/ledger');

  // Audit log
  logAudit({
    action: 'insert',
    table: 'holdings',
    recordId: parsed.scheme_code,
    newValues: { scheme_code: parsed.scheme_code, scheme_name: parsed.scheme_name, units: parsed.units, invested: parsed.invested },
  });
}

export async function deleteHolding(id: string) {
  const { supabase } = await requireUser();
  // Fetch record first for audit trail
  const { data: oldRecord } = await supabase.from('holdings').select('*').eq('id', id).single();
  const { error } = await supabase.from('holdings').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/ledger');

  // Audit log
  logAudit({
    action: 'delete',
    table: 'holdings',
    recordId: id,
    oldValues: oldRecord ?? undefined,
  });
}

export async function deleteAccount() {
  const { supabase, user } = await requireUser();

  // Delete all user data first (RLS ensures we only delete our own rows)
  const tables = ['transactions', 'categories', 'holdings', 'audit_log', 'user_preferences', 'payment_methods', 'category_groups'];
  for (const table of tables) {
    const { error } = await supabase.from(table).delete().eq('user_id', user.id);
    if (error) throw new Error(`Failed to delete ${table}: ${error.message}`);
  }

  // Attempt to delete the auth user via admin API (requires service_role key)
  const { getAdminClient } = await import('@/lib/supabase/admin');
  const admin = getAdminClient();
  if (admin) {
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) throw new Error(`Failed to delete auth user: ${error.message}`);
  }

  // If admin API is unavailable, the auth user persists but all data is gone.
  await supabase.auth.signOut();
}

export async function signOut() {
  const { supabase } = await requireUser();
  await supabase.auth.signOut();
}
