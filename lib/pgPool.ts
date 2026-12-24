import { Pool } from "pg";

/**
 * Global singleton PostgreSQL connection pool optimized for Neon Serverless PostgreSQL
 * (works with both pooled `-pooler.*.neon.tech` and direct `DATABASE_URL` strings):
 * - SSL enabled automatically for Neon / remote Postgres hosts
 * - Generous cold-wake timeouts (8s connect / 12s query) for Neon scale-to-zero resume
 * - Compact pool sizing (max: 3 serverless / 5 local; override via PG_POOL_MAX)
 * - Short idle timeout + allowExitOnIdle so Neon can cleanly suspend when idle
 * - TCP keepAlive + 30s circuit breaker with concise single-line logging (no noisy stack dumps)
 * - One-time schema initialization cache per key on globalThis
 */

const rawConnectionString = (process.env.DATABASE_URL || "").trim().replace(/^["']|["']$/g, "");
const connectionString = rawConnectionString.split("?")[0].trim();

const isLocalHost =
  rawConnectionString.includes("localhost") ||
  rawConnectionString.includes("127.0.0.1");

const isSslRequired =
  !rawConnectionString ||
  rawConnectionString.includes("sslmode=require") ||
  rawConnectionString.includes("neon.tech") ||
  !isLocalHost;

export function getDbProviderLabel(): "Neon PostgreSQL" | "PostgreSQL" {
  return rawConnectionString.toLowerCase().includes("neon.tech")
    ? "Neon PostgreSQL"
    : "PostgreSQL";
}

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
  const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  const envMax = Number(process.env.PG_POOL_MAX || 0);
  const poolMax = envMax > 0 ? envMax : isServerless ? 3 : 5;

  const created = new Pool({
    connectionString,
    ...(isSslRequired ? { ssl: { rejectUnauthorized: false } } : {}),
    max: poolMax,
    min: 0,
    idleTimeoutMillis: isServerless ? 10_000 : 20_000,
    // Neon free-tier compute scales to zero and wakes in ~1-3s on first connect
    connectionTimeoutMillis: 8_000,
    query_timeout: 12_000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10_000,
    allowExitOnIdle: true,
  });

  created.on("error", (err) => {
    const now = Date.now();
    if (!globalForPg.__ughamPgLastWarnAt || now - globalForPg.__ughamPgLastWarnAt > 15_000) {
      globalForPg.__ughamPgLastWarnAt = now;
      console.warn("[pgPool] Idle connection warning:", err.message);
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
    msg.includes("endpoint is disabled") ||
    code === "ECONNREFUSED" ||
    code === "ENOTFOUND" ||
    code === "ECONNRESET" ||
    code === "ETIMEDOUT" ||
    code === "57P01" ||
    code === "53300"
  );
}

export function isCircuitOpenError(err: any): boolean {
  return String(err?.message || "").includes("PostgreSQL circuit breaker open");
}

/**
 * Concise single-line fallback logger (suppresses noisy 30-line stack traces when circuit breaker is open).
 */
export function warnPgFallback(context: string, err: any) {
  if (isCircuitOpenError(err)) return;
  const now = Date.now();
  if (!globalForPg.__ughamPgLastWarnAt || now - globalForPg.__ughamPgLastWarnAt > 10_000) {
    globalForPg.__ughamPgLastWarnAt = now;
    console.warn(`[${context}] ${err?.message || err}`);
  }
}

/**
 * Returns false during the cooldown window after a connection/timeout failure
 * so API handlers immediately fall back without stalling requests.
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
      `[pgPool] PostgreSQL temporarily unreachable (${err?.message || "timeout"}). Using fallback for 30s before retrying.`
    );
  }
}

export function markPgHealthy() {
  globalForPg.__ughamPgDownUntil = 0;
}

/**
 * Deduplicates and caches one-time table initialization per key on globalThis.
 * Respects the circuit breaker so parallel requests never stall or spam stack traces.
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
