import { Pool } from "pg";

/**
 * Global singleton PostgreSQL connection pool with:
 * - Aiven PgBouncer transaction-mode compatibility (prefers DATABASE_POOL_URL over DATABASE_URL)
 * - Serverless-safe pool sizing (PG_POOL_MAX override, else 3 on Vercel / 6 local)
 * - Client-side query_timeout (safe under PgBouncer, unlike startup options)
 * - TCP keepAlive to prevent Aiven silent idle disconnects
 * - Lightweight circuit breaker (30s cooldown) so unreachable DB falls back in 0ms
 *   instead of hanging every API request for 8-9 seconds.
 * - One-time schema initialization cache per key on globalThis.
 */

const rawPoolUrl = (process.env.DATABASE_POOL_URL || "").trim().replace(/^["']|["']$/g, "");
const rawDirectUrl = (process.env.DATABASE_URL || "").trim().replace(/^["']|["']$/g, "");
const rawConnectionString = rawPoolUrl || rawDirectUrl;
const connectionString = rawConnectionString.split("?")[0].trim();

export const isPgBouncerConfigured = Boolean(
  rawPoolUrl ||
    rawConnectionString.toLowerCase().includes("pgbouncer=true")
);

export const isSslRequired =
  !rawConnectionString ||
  rawConnectionString.includes("sslmode=require") ||
  rawConnectionString.includes("aivencloud.com") ||
  !rawConnectionString.includes("localhost");

type GlobalWithPg = typeof globalThis & {
  __ughamPgPool?: Pool | null;
  __ughamDbInitPromises?: Record<string, Promise<void> | undefined>;
  __ughamPgDownUntil?: number;
  __ughamPgLastWarnAt?: number;
};

const globalForPg = globalThis as GlobalWithPg;

const PG_COOLDOWN_MS = 30_000;

function createSharedPool(): Pool | null {
  if (!connectionString) return null;
  // Tune pool size safely for Vercel serverless + Aiven max_connections = 15 (or PgBouncer)
  const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  const envMax = Number(process.env.PG_POOL_MAX || 0);
  const poolMax = envMax > 0 ? envMax : isServerless ? (isPgBouncerConfigured ? 5 : 3) : 6;

  const created = new Pool({
    connectionString,
    ...(isSslRequired ? { ssl: { rejectUnauthorized: false } } : {}),
    max: poolMax,
    min: 0,
    idleTimeoutMillis: isServerless ? 10_000 : 20_000,
    connectionTimeoutMillis: 4_000,
    // Client-side timeout avoids unsupported startup options on PgBouncer transaction poolers
    query_timeout: 8_000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10_000,
    allowExitOnIdle: true,
  });

  created.on("error", (err) => {
    const now = Date.now();
    if (!globalForPg.__ughamPgLastWarnAt || now - globalForPg.__ughamPgLastWarnAt > 15_000) {
      globalForPg.__ughamPgLastWarnAt = now;
      console.warn("PostgreSQL idle pool warning:", err.message);
    }
  });

  return created;
}

export const pgPool: Pool | null =
  globalForPg.__ughamPgPool !== undefined
    ? globalForPg.__ughamPgPool
    : (globalForPg.__ughamPgPool = createSharedPool());

function isTimeoutOrConnError(err: any): boolean {
  const msg = String(err?.message || "").toLowerCase();
  const code = String(err?.code || "").toUpperCase();
  return (
    msg.includes("timeout") ||
    msg.includes("terminated") ||
    msg.includes("econnrefused") ||
    msg.includes("enotfound") ||
    msg.includes("econnreset") ||
    msg.includes("etimedout") ||
    code === "ECONNREFUSED" ||
    code === "ENOTFOUND" ||
    code === "ECONNRESET" ||
    code === "ETIMEDOUT" ||
    code === "57P01"
  );
}

/**
 * Returns false during the cooldown window after a connection/timeout failure
 * so API handlers immediately fall back to local JSON storage without stalling.
 */
export function isPgAvailable(): boolean {
  if (!pgPool) return false;
  const downUntil = globalForPg.__ughamPgDownUntil || 0;
  return Date.now() >= downUntil;
}

export function markPgUnavailable(err?: any) {
  const now = Date.now();
  globalForPg.__ughamPgDownUntil = now + PG_COOLDOWN_MS;
  if (!globalForPg.__ughamPgLastWarnAt || now - globalForPg.__ughamPgLastWarnAt > 15_000) {
    globalForPg.__ughamPgLastWarnAt = now;
    console.warn(
      `[pgPool] PostgreSQL temporarily unreachable (${err?.message || "timeout"}). Using fast local JSON fallback for 30s before retrying.`
    );
  }
}

export function markPgHealthy() {
  globalForPg.__ughamPgDownUntil = 0;
}

/**
 * Deduplicates and caches one-time table initialization per key on globalThis.
 * Respects the circuit breaker so parallel cold-start requests never queue for 9+ seconds.
 */
export async function runOnceInitialized(key: string, fn: () => Promise<void>): Promise<void> {
  if (!pgPool) {
    await fn();
    return;
  }
  if (!isPgAvailable()) {
    throw new Error("PostgreSQL circuit breaker open (fast local fallback active)");
  }
  if (!globalForPg.__ughamDbInitPromises) {
    globalForPg.__ughamDbInitPromises = {};
  }
  const cache = globalForPg.__ughamDbInitPromises;
  if (!cache[key]) {
    cache[key] = fn()
      .then(() => {
        markPgHealthy();
      })
      .catch((err) => {
        delete cache[key];
        if (isTimeoutOrConnError(err)) {
          markPgUnavailable(err);
        }
        throw err;
      });
  }
  return cache[key];
}
