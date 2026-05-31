/**
 * Reject ASCII control characters (0x00–0x1F except \t, \n, \r) and DEL (0x7F).
 * These have no legitimate use in transaction descriptions or notes.
 * This provides defense-in-depth beyond React's JSX escaping.
 */
const CONTROL_RE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;

export function sanitizeText(input: string): string {
  return input.replace(CONTROL_RE, '').trim();
}

export function validateCleanText(input: string): boolean {
  return !CONTROL_RE.test(input);
}
