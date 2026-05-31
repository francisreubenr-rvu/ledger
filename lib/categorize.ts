import 'server-only';
import { keywordCategorize } from './autocategorize';

/**
 * Server-side AI categorization with a resilient cascade:
 *   1. Gemini (primary)
 *   2. OpenRouter (backup — used on any Gemini failure, esp. 429 rate-limit)
 *   3. Keyword matcher (always available; no key needed)
 *
 * Keys are read from the server environment only and never reach the client.
 */

export interface CatItem {
  id: string;
  description: string;
  note?: string | null;
  amount: number;
  type: 'income' | 'expense' | 'transfer';
}

export type Provider = 'gemini' | 'openrouter' | 'keyword';
export interface CatResult {
  results: Record<string, string>; // id -> category
  provider: Provider;
}

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || 'google/gemini-2.0-flash-001';

function buildPrompt(items: CatItem[], expenseCats: string[], incomeCats: string[]): string {
  return [
    'You categorize Indian bank/UPI transactions. For EACH transaction, choose the single best category.',
    `Expense categories: ${expenseCats.join(', ')}.`,
    `Income categories: ${incomeCats.join(', ')}.`,
    'Rules: if type is "transfer", always return "Transfer". For "income" pick from income categories, else from expense categories. Use "Other" / "Other Income" only when nothing fits.',
    'Respond with ONLY a JSON object mapping each id to its category. No prose, no markdown.',
    'Transactions:',
    JSON.stringify(items.map((i) => ({ id: i.id, text: `${i.description} ${i.note ?? ''}`.trim(), type: i.type }))),
  ].join('\n');
}

function extractJson(text: string): Record<string, string> {
  const cleaned = text.replace(/```json\s*|\s*```/g, '').trim();
  // Models return either an object map {id: category} OR an array
  // [{id, category}] — accept both. Slice to the outermost JSON token.
  const firstObj = cleaned.indexOf('{');
  const firstArr = cleaned.indexOf('[');
  const useArray = firstArr !== -1 && (firstObj === -1 || firstArr < firstObj);
  const start = useArray ? firstArr : firstObj;
  const end = useArray ? cleaned.lastIndexOf(']') : cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('No JSON in model output');
  const parsed = JSON.parse(cleaned.slice(start, end + 1));

  if (Array.isArray(parsed)) {
    const map: Record<string, string> = {};
    for (const row of parsed) {
      const id = row?.id ?? row?.ID;
      const cat = row?.category ?? row?.cat ?? row?.value;
      if (id != null && typeof cat === 'string') map[String(id)] = cat;
    }
    return map;
  }
  // object form: could be {id: "Cat"} or {id: {category: "Cat"}}
  const map: Record<string, string> = {};
  for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
    if (typeof v === 'string') map[k] = v;
    else if (v && typeof v === 'object' && typeof (v as { category?: string }).category === 'string') {
      map[k] = (v as { category: string }).category;
    }
  }
  return map;
}

async function callGemini(prompt: string): Promise<Record<string, string>> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('no-gemini-key');
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': key,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0, responseMimeType: 'application/json' },
      }),
    },
  );
  if (!res.ok) throw new Error(`gemini-${res.status}`); // 429 → cascade to OpenRouter
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  return extractJson(text);
}

async function callOpenRouter(prompt: string): Promise<Record<string, string>> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error('no-openrouter-key');
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: OPENROUTER_MODEL,
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  if (!res.ok) throw new Error(`openrouter-${res.status}`);
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content ?? '';
  return extractJson(text);
}

/** Categorize a batch. Never throws — always returns a category for every item. */
export async function categorizeBatch(
  items: CatItem[],
  expenseCats: string[],
  incomeCats: string[],
): Promise<CatResult> {
  if (items.length === 0) return { results: {}, provider: 'keyword' };

  // transfers are fixed; only send the rest to the model
  const fixed: Record<string, string> = {};
  const toModel = items.filter((i) => {
    if (i.type === 'transfer') { fixed[i.id] = 'Transfer'; return false; }
    return true;
  });

  let provider: Provider = 'keyword';
  let modelResults: Record<string, string> = {};

  if (toModel.length) {
    const prompt = buildPrompt(toModel, expenseCats, incomeCats);
    try {
      modelResults = await callGemini(prompt);
      provider = 'gemini';
    } catch {
      try {
        modelResults = await callOpenRouter(prompt);
        provider = 'openrouter';
      } catch {
        provider = 'keyword';
      }
    }
  }

  // assemble, validating against the allowed sets; keyword-fill any gaps
  const expenseSet = new Set(expenseCats);
  const incomeSet = new Set(incomeCats);
  const results: Record<string, string> = { ...fixed };
  for (const item of toModel) {
    const guess = modelResults[item.id];
    const valid = item.type === 'income' ? incomeSet.has(guess) : expenseSet.has(guess);
    if (guess && valid) {
      results[item.id] = guess;
    } else {
      results[item.id] = item.type === 'income'
        ? 'Other Income'
        : keywordCategorize(`${item.description} ${item.note ?? ''}`);
    }
  }
  return { results, provider };
}
