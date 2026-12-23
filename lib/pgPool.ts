import { Pool } from "pg";

/**
 * Global singleton PostgreSQL connection pool (direct DATABASE_URL):
 * - Low serverless-safe pool sizing (max: 2 on Vercel / 3 local) to fit Aiven's 15-connection limit
 * - Short idle timeout + allowExitOnIdle so unused connections release immediately
 * - TCP keepAlive to prevent Aiven silent idle disconnects
 * - Client-side query_timeout (8s) + 30s circuit breaker (including 53300 slot exhaustion)
 *   so unreachable DB falls back immediately instead of stalling requests.
 * - One-time schema initialization cache per key on globalThis.
 */

const rawConnectionString = (process.env.DATABASE_URL || "").trim().replace(/^["']|["']$/g, "");
const connectionString = rawConnectionString.split("?")[0].trim();

const isSslRequired =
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
  // Keep direct pool small so Vercel instances + local dev stay under Aiven max_connections = 15
  const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  const envMax = Number(process.env.PG_POOL_MAX || 0);
  const poolMax = envMax > 0 ? envMax : isServerless ? 2 : 3;

  const created = new Pool({
    connectionString,
    ...(isSslRequired ? { ssl: { rejectUnauthorized: false } } : {}),
    max: poolMax,
    min: 0,
    idleTimeoutMillis: isServerless ? 8_000 : 12_000,
    connectionTimeoutMillis: 4_000,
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
    msg.includes("remaining connection slots") ||
    msg.includes("too many clients") ||
    msg.includes("econnrefused") ||
    msg.includes("enotfound") ||
    msg.includes("econnreset") ||
    msg.includes("etimedout") ||
    code === "ECONNREFUSED" ||
    code === "ENOTFOUND" ||
    code === "ECONNRESET" ||
    code === "ETIMEDOUT" ||
    code === "57P01" ||
    code === "53300"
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
