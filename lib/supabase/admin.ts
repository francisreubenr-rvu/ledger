import { createClient } from '@supabase/supabase-js';

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

/**
 * Admin Supabase client using the service_role key.
 * Can delete auth users and bypass RLS.
 * Falls back gracefully — if SUPABASE_SERVICE_ROLE_KEY is not set,
 * getClient() returns null and callers must handle the missing key.
 */
export function getAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;
  return createClient(URL, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
