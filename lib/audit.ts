import { createClient } from '@/lib/supabase/server';

type AuditAction = 'insert' | 'update' | 'delete';
type AuditTable = 'transactions' | 'categories' | 'holdings';

export async function logAudit(params: {
  action: AuditAction;
  table: AuditTable;
  recordId?: string;
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
}) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return; // silently skip if no user (shouldn't happen, but safe)

    await supabase.from('audit_log').insert({
      user_id: user.id,
      action: params.action,
      table_name: params.table,
      record_id: params.recordId ?? null,
      old_values: params.oldValues ?? null,
      new_values: params.newValues ?? null,
    });
  } catch {
    // Silently fail — audit logging should never break the main flow
    console.error('Audit log write failed:', params);
  }
}
