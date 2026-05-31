import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { parseTransactionText, parseReceiptImage } from '@/lib/parse-transaction';
import { checkRateLimit } from '@/lib/rate-limit';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '@/lib/categories';

export const runtime = 'nodejs';

/**
 * POST /api/parse-transaction
 *
 * Accepts natural language text or a base64-encoded receipt image.
 * Uses the 3-tier AI pipeline (Gemini -> OpenRouter -> keyword) to extract
 * structured transaction data.
 *
 * Body: { text?: string, imageBase64?: string }
 * Returns: { merchant, amount, category, date, method, note, confidence }
 *
 * Auth-gated: only signed-in users can call this.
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

  let body: { text?: string; imageBase64?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { text, imageBase64 } = body;

  if (!text && !imageBase64) {
    return NextResponse.json(
      { error: 'Provide either "text" or "imageBase64"' },
      { status: 400 },
    );
  }

  // Load the user's own category names (customisation-aware) — union of expense + income
  const { data: cats } = await supabase.from('categories').select('name,kind');
  const allCategories = [
    ...(cats?.filter((c) => c.kind === 'expense').map((c) => c.name) ?? EXPENSE_CATEGORIES),
    ...(cats?.filter((c) => c.kind === 'income').map((c) => c.name) ?? INCOME_CATEGORIES),
  ];

  try {
    const result = imageBase64
      ? await parseReceiptImage(imageBase64, allCategories)
      : await parseTransactionText(text!, allCategories);

    return NextResponse.json(result);
  } catch (err) {
    console.error('parse-transaction error:', err);
    return NextResponse.json(
      { error: 'Failed to parse transaction' },
      { status: 500 },
    );
  }
}
