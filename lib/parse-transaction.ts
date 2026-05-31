import 'server-only';
import { keywordCategorize, looksLikeIncome } from './autocategorize';

/**
 * Server-side transaction parser with AI extraction and 3-tier fallback:
 *   1. Gemini (primary, supports both text and image)
 *   2. OpenRouter (backup on Gemini failure)
 *   3. Keyword matching (always available)
 */

export interface ParsedTransaction {
  merchant: string;
  amount: number;
  category: string;
  date: string;
  method: string;
  note: string;
  confidence: 'high' | 'medium' | 'low';
}

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || 'google/gemini-2.0-flash-001';

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

interface RawExtraction {
  merchant?: string;
  amount?: number;
  category?: string;
  date?: string;
  method?: string;
  note?: string;
}

function buildParsePrompt(text: string, categories: string[]): string {
  return [
    'You parse Indian transaction descriptions. Extract the following fields and return ONLY valid JSON.',
    'No prose, no markdown, no explanation.',
    JSON.stringify(
      {
        merchant: 'string — the business/merchant/payee name from the description',
        amount: 'number — the transaction amount, always positive, no currency symbols, no commas',
        category: 'string — must be one of: ' + categories.join(', '),
        date: 'string — YYYY-MM-DD format (use today if not specified or unclear)',
        method: 'string — one of: UPI, Cash, Card, Net Banking',
        note: 'string — any additional context (e.g. "dinner with friends", "monthly rent")',
      },
      null,
      2,
    ),
    'User\'s categories: ' + categories.join(', '),
    'Input: ' + text,
  ].join('\n');
}

function extractJson(text: string): RawExtraction {
  const cleaned = text.replace(/```json\s*|\s*```/g, '').trim();
  const firstObj = cleaned.indexOf('{');
  const lastObj = cleaned.lastIndexOf('}');
  if (firstObj === -1 || lastObj === -1) throw new Error('No JSON in model output');
  const parsed = JSON.parse(cleaned.slice(firstObj, lastObj + 1)) as RawExtraction;
  return parsed;
}

function fallbackParse(text: string, categories: string[]): ParsedTransaction {
  const isIncome = looksLikeIncome(text);
  const cat = isIncome ? 'Other Income' : keywordCategorize(text);

  // Try to extract amount from text (e.g. "paid 450 for pizza", "450 rs", "₹450")
  const amountMatch = text.match(/(?:paid|rs\.?|₹|spent|transferred|sent|credited|received)\s*([0-9,]+(?:\.[0-9]{1,2})?)/i);
  const amount = amountMatch ? parseFloat(amountMatch[1].replace(/,/g, '')) : 0;

  // Try to extract merchant — last word(s) that isn't a known keyword
  const stopWords = new Set(['paid', 'for', 'to', 'at', 'in', 'by', 'rs', '₹', 'the', 'a', 'an', 'and', 'or', 'of']);
  const words = text.split(/\s+/);
  const merchant = words.filter((w) => !stopWords.has(w.toLowerCase()) && isNaN(parseFloat(w)) && !w.startsWith('₹')).slice(-2).join(' ') || text.slice(0, 40);

  return {
    merchant: merchant.slice(0, 60),
    amount,
    category: cat,
    date: todayStr(),
    method: text.toUpperCase().includes('UPI') ? 'UPI' : text.toUpperCase().includes('CARD') ? 'Card' : 'UPI',
    note: text,
    confidence: 'low',
  };
}

// ── Gemini callers ────────────────────────────────────────────────────

async function callGeminiText(prompt: string): Promise<RawExtraction> {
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
  if (!res.ok) throw new Error('gemini-' + res.status);
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  return extractJson(text);
}

async function callGeminiVision(
  base64Image: string,
  prompt: string,
): Promise<RawExtraction> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('no-gemini-key');

  // Ensure no data URI prefix
  const imageData = base64Image.replace(/^data:image\/\w+;base64,/, '');
  const mimeType = base64Image.startsWith('data:')
    ? base64Image.match(/^data:([^;]+);/)?.[1] ?? 'image/jpeg'
    : 'image/jpeg';

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': key,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inlineData: { mimeType, data: imageData } },
            ],
          },
        ],
        generationConfig: { temperature: 0, responseMimeType: 'application/json' },
      }),
    },
  );
  if (!res.ok) throw new Error('gemini-' + res.status);
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  return extractJson(text);
}

async function callOpenRouter(prompt: string): Promise<RawExtraction> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error('no-openrouter-key');
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: OPENROUTER_MODEL,
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  if (!res.ok) throw new Error('openrouter-' + res.status);
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content ?? '';
  return extractJson(text);
}

// ── Validation helpers ────────────────────────────────────────────────

function validateExtraction(
  raw: RawExtraction,
  categories: string[],
): { data: ParsedTransaction; valid: boolean } {
  const expenseSet = new Set(categories);
  const amount = typeof raw.amount === 'number' && raw.amount > 0 ? raw.amount : 0;
  const category =
    raw.category && expenseSet.has(raw.category) ? raw.category : '';
  const date = raw.date && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : todayStr();
  const method = ['UPI', 'Cash', 'Card', 'Net Banking'].includes(raw.method ?? '')
    ? raw.method!
    : 'UPI';
  const merchant = (raw.merchant ?? '').trim().slice(0, 80) || 'Unknown';
  const note = (raw.note ?? '').trim().slice(0, 500);

  // If amount is 0 or category is empty, the AI didn't give us useful data
  const valid = amount > 0 && category.length > 0;
  return {
    data: { merchant, amount, category, date, method, note, confidence: valid ? 'high' : 'low' },
    valid,
  };
}

// ── Public API ────────────────────────────────────────────────────────

/**
 * Parse a transaction from natural language text.
 * Uses Gemini first, falls through to OpenRouter, then keyword matching.
 */
export async function parseTransactionText(
  text: string,
  categories: string[],
): Promise<ParsedTransaction> {
  const prompt = buildParsePrompt(text, categories);

  // Tier 1: Gemini
  try {
    const raw = await callGeminiText(prompt);
    const { data, valid } = validateExtraction(raw, categories);
    if (valid) return data;
    // If Gemini returned incomplete data, try OpenRouter
  } catch {
    // Fall through
  }

  // Tier 2: OpenRouter
  try {
    const raw = await callOpenRouter(prompt);
    const { data, valid } = validateExtraction(raw, categories);
    if (valid) return { ...data, confidence: 'medium' as const };
  } catch {
    // Fall through
  }

  // Tier 3: Keyword fallback
  return { ...fallbackParse(text, categories), confidence: 'low' };
}

/**
 * Parse a transaction from a receipt/base64-encoded image.
 * Sends to Gemini Pro Vision with OCR extraction prompt.
 * Falls back to text-based keyword matching on failure.
 */
export async function parseReceiptImage(
  base64: string,
  categories: string[],
): Promise<ParsedTransaction> {
  const ocrPrompt = [
    'You are an OCR receipt parser. Read the text in this receipt image carefully.',
    'Extract the following fields and return ONLY valid JSON. No prose, no markdown.',
    JSON.stringify(
      {
        merchant: 'string — the store/business/merchant name from the receipt header',
        amount: 'number — the total/grand total amount paid, always positive, no currency symbols, no commas',
        category: 'string — must be one of: ' + categories.join(', '),
        date: 'string — YYYY-MM-DD format (from the receipt date)',
        method: 'string — one of: UPI, Cash, Card, Net Banking (from the payment info on receipt)',
        note: 'string — brief summary of items purchased (e.g. "groceries, vegetables")',
      },
      null,
      2,
    ),
    'User\'s categories: ' + categories.join(', '),
  ].join('\n');

  // Tier 1: Gemini Vision
  try {
    const raw = await callGeminiVision(base64, ocrPrompt);
    const { data, valid } = validateExtraction(raw, categories);
    if (valid) return data;
  } catch {
    // Fall through
  }

  // Tier 2: If image parsing fails, there is nothing meaningful to keyword-match on an image.
  // Return a minimal result so the UI can prompt the user.
  return {
    merchant: '',
    amount: 0,
    category: '',
    date: todayStr(),
    method: 'UPI',
    note: '',
    confidence: 'low',
  };
}
