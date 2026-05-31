import 'server-only';
import { createClient } from '@supabase/supabase-js';

/**
 * Mutual-fund NAV via the public AMFI feed (free, no key).
 * Feed: https://www.amfiindia.com/spages/NAVAll.txt
 * Format per data line: Scheme Code;ISIN;ISIN;Scheme Name;NAV;Date
 *
 * Cached in the shared PostgreSQL nav_cache table so all serverless function
 * instances share one copy instead of each cold-start re-fetching the
 * ~1.5 MB AMFI file.
 */

const AMFI_URL = 'https://portal.amfiindia.com/spages/NAVAll.txt';

export interface NavRecord { code: string; name: string; nav: number; date: string; }

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/** Lightweight Supabase client — no auth because NAV data is public. */
function getDb() {
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

const TTL_MS = 6 * 60 * 60 * 1000; // 6h — AMFI publishes once per business day

/**
 * Ensure the nav_cache table has fresh data.
 *
 * Checks whether the cached data is stale or empty and only fetches from AMFI
 * when necessary — gating so that many concurrent cold-starts don't all hit
 * the AMFI endpoint simultaneously.
 */
async function ensureCacheFresh(): Promise<void> {
  const supabase = getDb();

  // 1. Check recency of cached data.
  const { data: recent } = await supabase
    .from('nav_cache')
    .select('updated_at')
    .order('updated_at', { ascending: false })
    .limit(1);

  if (recent && recent.length > 0) {
    const age = Date.now() - new Date(recent[0].updated_at).getTime();
    if (age < TTL_MS) return; // still fresh enough
  }

  // 2. Fetch the full AMFI feed.
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    const res = await fetch(AMFI_URL, {
      next: { revalidate: 21600 },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`amfi-${res.status}`);
    const text = await res.text();

    // 3. Parse and upsert in batches (the full feed is ~40k rows).
    const batch: Array<{
      scheme_code: string;
      scheme_name: string;
      nav: number;
      nav_date: string;
      updated_at: string;
    }> = [];

    for (const line of text.split('\n')) {
      const parts = line.split(';');
      if (parts.length < 6) continue;                 // skip fund-house headers / blanks
      const code = parts[0].trim();
      if (!/^\d+$/.test(code)) continue;              // skip the column header row
      const nav = parseFloat(parts[4]);
      if (isNaN(nav)) continue;
      batch.push({
        scheme_code: code,
        scheme_name: parts[3].trim(),
        nav,
        nav_date: parts[5].trim(),
        updated_at: new Date().toISOString(),
      });
    }

    for (let i = 0; i < batch.length; i += 500) {
      const chunk = batch.slice(i, i + 500);
      const { error } = await supabase
        .from('nav_cache')
        .upsert(chunk, { onConflict: 'scheme_code' });
      if (error) {
        console.error('nav cache upsert error (non-fatal):', error.message);
      }
    }
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Fallback: fetch AMFI data directly into an in-memory Map.
 * Used when the nav_cache table doesn't exist yet (pre-migration) or when the
 * database is unreachable.
 */
async function fetchAmfiDirect(): Promise<Map<string, NavRecord>> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    const res = await fetch(AMFI_URL, {
      next: { revalidate: 21600 },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`amfi-${res.status}`);
    const text = await res.text();
    const byCode = new Map<string, NavRecord>();
    for (const line of text.split('\n')) {
      const parts = line.split(';');
      if (parts.length < 6) continue;                 // skip fund-house headers / blanks
      const code = parts[0].trim();
      if (!/^\d+$/.test(code)) continue;              // skip the column header row
      const nav = parseFloat(parts[4]);
      if (isNaN(nav)) continue;
      byCode.set(code, { code, name: parts[3].trim(), nav, date: parts[5].trim() });
    }
    return byCode;
  } finally {
    clearTimeout(timeout);
  }
}

export async function getNavs(codes: string[]): Promise<Record<string, NavRecord>> {
  if (codes.length === 0) return {};

  const supabase = getDb();

  try {
    await ensureCacheFresh();

    const { data: rows } = await supabase
      .from('nav_cache')
      .select('*')
      .in('scheme_code', codes);

    if (rows) {
      const out: Record<string, NavRecord> = {};
      for (const r of rows) {
        out[r.scheme_code] = {
          code: r.scheme_code,
          name: r.scheme_name,
          nav: Number(r.nav),
          date: r.nav_date,
        };
      }
      return out;
    }
  } catch {
    // DB unavailable — fall through to direct AMFI fetch
  }

  // Fallback: direct AMFI fetch (pre-migration / DB unavailable)
  const byCode = await fetchAmfiDirect();
  const out: Record<string, NavRecord> = {};
  for (const c of codes) {
    const r = byCode.get(c.trim());
    if (r) out[c] = r;
  }
  return out;
}

/** Lightweight name search so the user can find a scheme code to add a holding. */
export async function searchSchemes(query: string, limit = 12): Promise<NavRecord[]> {
  const q = query.trim().toLowerCase();
  if (q.length < 3) return [];

  const supabase = getDb();

  try {
    await ensureCacheFresh();

    const { data: rows } = await supabase
      .from('nav_cache')
      .select('*')
      .ilike('scheme_name', `%${q}%`)
      .limit(limit);

    if (rows && rows.length > 0) {
      return rows.map(r => ({
        code: r.scheme_code,
        name: r.scheme_name,
        nav: Number(r.nav),
        date: r.nav_date,
      }));
    }
  } catch {
    // DB unavailable — fall through to direct AMFI fetch
  }

  // Fallback: direct AMFI fetch (pre-migration / DB unavailable)
  const byCode = await fetchAmfiDirect();
  const hits: NavRecord[] = [];
  for (const rec of byCode.values()) {
    if (rec.name.toLowerCase().includes(q)) {
      hits.push(rec);
      if (hits.length >= limit) break;
    }
  }
  return hits;
}
