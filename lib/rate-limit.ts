/**
 * Rate limiter for API routes and server actions.
 *
 * Uses @upstash/ratelimit when UPSTASH_REDIS_URL and UPSTASH_REDIS_TOKEN
 * are configured (production/Vercel). Falls back to an in-memory store for
 * single-instance deployments (dev, preview).
 *
 * IMPORTANT: the in-memory limiter resets on server restart and is per-process.
 * It will NEVER block legitimate use — only slows down rapid-fire requests.
 */

import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

// ── Upstash (production) ────────────────────────────────────────────

const hasUpstash = !!(process.env.UPSTASH_REDIS_URL && process.env.UPSTASH_REDIS_TOKEN);

const upstashRedis = hasUpstash
  ? new Redis({
      url: process.env.UPSTASH_REDIS_URL!,
      token: process.env.UPSTASH_REDIS_TOKEN!,
    })
  : null;

function upstashRatelimit(
  limiter: ReturnType<typeof Ratelimit.slidingWindow>,
  prefix: string,
) {
  if (!upstashRedis) return null;
  return new Ratelimit({
    redis: upstashRedis,
    limiter,
    analytics: true,
    prefix,
  });
}

// ── In-memory fallback (single-instance, resets on restart) ─────────

const memoryStore = new Map<string, { count: number; resetAt: number }>();

/** Interval that sweeps expired entries every 60 s. */
const CLEANUP_INTERVAL_MS = 60_000;
let cleanupTimer: ReturnType<typeof setInterval> | null = null;

function startCleanup() {
  if (cleanupTimer) return;
  cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of memoryStore) {
      if (now > entry.resetAt) memoryStore.delete(key);
    }
  }, CLEANUP_INTERVAL_MS);
}

function memoryCheck(key: string, maxRequests: number, windowMs: number) {
  const now = Date.now();
  const entry = memoryStore.get(key);
  if (!entry || now > entry.resetAt) {
    memoryStore.set(key, { count: 1, resetAt: now + windowMs });
    startCleanup();
    return { allowed: true, remaining: maxRequests - 1 };
  }
  if (entry.count >= maxRequests) {
    return { allowed: false, remaining: 0 };
  }
  entry.count++;
  return { allowed: true, remaining: maxRequests - entry.count };
}

// ── Tiered limiters ─────────────────────────────────────────────────

const apiLimiter = upstashRatelimit(
  Ratelimit.slidingWindow(10, '1 m'),
  'ratelimit:api',
);
const authLimiter = upstashRatelimit(
  Ratelimit.slidingWindow(30, '1 m'),
  'ratelimit:auth',
);
const loginLimiter = upstashRatelimit(
  Ratelimit.slidingWindow(5, '5 m'),
  'ratelimit:login',
);

// ── Public helpers ──────────────────────────────────────────────────

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
}

/**
 * Apply a rate limit check.
 *
 * @param identifier — unique key per user/IP (e.g. `user.id` or `ip:${ip}`)
 * @param tier — which tier to check
 * @returns `{ allowed, remaining }`
 */
export async function checkRateLimit(
  identifier: string,
  tier: 'api' | 'auth' | 'login' = 'api',
): Promise<RateLimitResult> {
  if (hasUpstash) {
    const limiter =
      tier === 'login' ? loginLimiter
      : tier === 'auth' ? authLimiter
      : apiLimiter;
    if (!limiter) return { allowed: true, remaining: 999 };
    const { success, remaining } = await limiter.limit(identifier);
    return { allowed: success, remaining };
  }

  // In-memory fallback
  const configs: Record<string, { max: number; windowMs: number }> = {
    api: { max: 10, windowMs: 60_000 },
    auth: { max: 30, windowMs: 60_000 },
    login: { max: 5, windowMs: 300_000 },
  };
  const c = configs[tier];
  return memoryCheck(identifier, c.max, c.windowMs);
}

/** Reset the in-memory store (useful in tests). */
export function resetMemoryStore() {
  memoryStore.clear();
}
