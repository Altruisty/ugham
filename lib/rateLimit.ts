import { NextResponse } from "next/server";

/**
 * Lightweight in-memory sliding-window rate limiter.
 * Note: Per-instance on serverless. Sufficient for brute-force mitigation on OTP/login
 * without requiring Redis. Upgrade to shared store only if load tests warrant it.
 */

interface BucketEntry {
  count: number;
  resetAt: number;
}

type GlobalWithBuckets = typeof globalThis & {
  __ughamRateBuckets?: Map<string, BucketEntry>;
};

const g = globalThis as GlobalWithBuckets;
const buckets: Map<string, BucketEntry> =
  g.__ughamRateBuckets ?? (g.__ughamRateBuckets = new Map<string, BucketEntry>());

export function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

function pruneExpired(now: number) {
  if (buckets.size < 2000) return;
  for (const [k, v] of Array.from(buckets.entries())) {
    if (v.resetAt <= now) buckets.delete(k);
  }
}

export function checkRateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
}): { allowed: boolean; retryAfterSec: number; remaining: number } {
  const now = Date.now();
  pruneExpired(now);
  const existing = buckets.get(params.key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(params.key, { count: 1, resetAt: now + params.windowMs });
    return { allowed: true, retryAfterSec: 0, remaining: Math.max(0, params.limit - 1) };
  }

  existing.count += 1;
  if (existing.count > params.limit) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec, remaining: 0 };
  }
  return {
    allowed: true,
    retryAfterSec: 0,
    remaining: Math.max(0, params.limit - existing.count),
  };
}

export function rateLimitResponse(retryAfterSec: number, message?: string): NextResponse {
  return NextResponse.json(
    {
      success: false,
      error: message || `Too many requests. Please try again in ${retryAfterSec} seconds.`,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSec),
      },
    }
  );
}
