import { Pool } from "pg";

/**
 * Global singleton PostgreSQL connection pool with:
 * - Raised pool limit (max: 10) for parallel Admin Dashboard requests
 * - TCP keepAlive to prevent Aiven silent idle disconnects
 * - Lightweight circuit breaker (30s cooldown) so unreachable DB falls back in 0ms
 *   instead of hanging every API request for 8-9 seconds.
 * - One-time schema initialization cache per key on globalThis.
 */

const rawConnectionString = (process.env.DATABASE_URL || "").trim().replace(/^["']|["']$/g, "");
const connectionString = rawConnectionString.split("?")[0].trim();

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
  const maxPool = Math.min(10, Math.max(1, Number(process.env.PG_POOL_MAX) || 3));
  const rejectUnauthorized = process.env.PG_SSL_REJECT_UNAUTHORIZED === "true";
  const created = new Pool({
    connectionString,
    ssl: {
      rejectUnauthorized,
    },
    max: maxPool,
    min: 0,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 4_000,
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
