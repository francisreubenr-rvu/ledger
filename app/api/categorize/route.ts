import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { categorizeBatch, type CatItem } from '@/lib/categorize';
import { checkRateLimit } from '@/lib/rate-limit';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '@/lib/categories';
import { CategorizeRequestSchema } from '@/lib/validation';
import { ZodError } from 'zod';

export const runtime = 'nodejs';

/**
 * POST /api/categorize
 * Body: { items: CatItem[] }  (used by the import-review step before commit)
 * Returns: { results: { [id]: category }, provider }
 * Auth-gated: only a signed-in user can call it.
 */
export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { allowed, remaining } = await checkRateLimit(user.id, 'api');
  if (!allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please slow down.' },
      { status: 429, headers: { 'X-RateLimit-Remaining': String(remaining) } },
    );
  }

  let items: CatItem[];
  try {
    const body = await req.json();
    const parsed = CategorizeRequestSchema.parse(body);
    items = parsed.items as CatItem[];
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json({ error: 'Invalid request', details: err.issues }, { status: 400 });
    }
    return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }

  // load the user's own category names (customisation-aware)
  const { data: cats } = await supabase.from('categories').select('name,kind');
  const expense = cats?.filter((c) => c.kind === 'expense').map((c) => c.name) ?? EXPENSE_CATEGORIES;
  const income = cats?.filter((c) => c.kind === 'income').map((c) => c.name) ?? INCOME_CATEGORIES;

  const out = await categorizeBatch(items, expense, income);
  return NextResponse.json(out);
}
