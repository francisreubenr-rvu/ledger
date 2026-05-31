import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';
import { getNavs, searchSchemes } from '@/lib/nav';
import { NavRequestSchema } from '@/lib/validation';
import { ZodError } from 'zod';

export const runtime = 'nodejs';

/**
 * GET /api/nav?codes=120716,119551   → { [code]: {code,name,nav,date} }
 * GET /api/nav?q=nifty index         → NavRecord[] (scheme search)
 * Auth-gated.
 */
export async function GET(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { allowed, remaining } = await checkRateLimit(user.id, 'auth');
  if (!allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please slow down.' },
      { status: 429, headers: { 'X-RateLimit-Remaining': String(remaining) } },
    );
  }

  const { searchParams } = new URL(req.url);
  const rawQ = searchParams.get('q');
  const rawCodes = searchParams.get('codes');

  let q: string | undefined;
  let codes: string | undefined;
  try {
    const parsed = NavRequestSchema.parse({ codes: rawCodes ?? undefined, q: rawQ ?? undefined });
    q = parsed.q;
    codes = parsed.codes;
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: err.issues }, { status: 400 });
    }
    throw err;
  }

  try {
    if (q) return NextResponse.json({ results: await searchSchemes(q) });
    if (codes) return NextResponse.json({ navs: await getNavs(codes.split(',').filter(Boolean)) });
    return NextResponse.json({ error: 'Provide ?codes= or ?q=' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'NAV feed unavailable' }, { status: 502 });
  }
}
