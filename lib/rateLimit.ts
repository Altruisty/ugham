/**
 * Lightweight sliding-window in-memory rate limiter (no Redis required).
 * Note: Per serverless instance on Vercel; protects hot endpoints from burst abuse
 * without changing authentication or user-facing workflows.
 */

interface Bucket {
  hits: number[];
}

const g = globalThis as typeof globalThis & { __ughamRateBuckets?: Map<string, Bucket> };

function getStore(): Map<string, Bucket> {
  if (!g.__ughamRateBuckets) g.__ughamRateBuckets = new Map();
  return g.__ughamRateBuckets;
}

export function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}

export function checkRateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
}): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const store = getStore();
  const now = Date.now();
  const cutoff = now - params.windowMs;
  const existing = store.get(params.key) || { hits: [] };
  existing.hits = existing.hits.filter((ts) => ts > cutoff);

  if (existing.hits.length >= params.limit) {
    const oldest = existing.hits[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + params.windowMs - now) / 1000));
    store.set(params.key, existing);
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  existing.hits.push(now);
  store.set(params.key, existing);

  // Light periodic cleanup to prevent unbounded Map growth
  if (store.size > 5000) {
    for (const [k, b] of Array.from(store.entries())) {
      if (b.hits.every((ts) => ts <= cutoff)) store.delete(k);
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, params.limit - existing.hits.length),
    retryAfterSec: 0,
  };
}
