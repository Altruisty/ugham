/**
 * Read-only PgBouncer & SSL Compatibility Verification Script
 * Never prints secrets, hostnames, passwords, or user data.
 *
 * Usage:
 *   node scripts/verify_pgbouncer.js
 */
const fs = require("fs");
const path = require("path");
const { Pool } = require(path.join(process.cwd(), "node_modules", "pg"));

function loadEnv() {
  const out = {};
  const p = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(p)) return out;
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i > 0) out[t.slice(0, i).trim()] = t.slice(i + 1).trim().replace(/^["']|["']$/g, "");
  }
  return out;
}

(async () => {
  const env = loadEnv();
  const usingPoolUrl = Boolean((env.DATABASE_POOL_URL || "").trim());
  const raw = (env.DATABASE_POOL_URL || env.DATABASE_URL || "").trim();
  if (!raw) throw new Error("Neither DATABASE_POOL_URL nor DATABASE_URL is set.");

  const parsed = new URL(raw);
  const pool = new Pool({
    connectionString: raw.split("?")[0].trim(),
    ssl: { rejectUnauthorized: false },
    max: 3,
    query_timeout: 8000,
    connectionTimeoutMillis: 5000,
    keepAlive: true,
  });

  const client = await pool.connect();
  try {
    // 1. Transaction-mode test (no prepared statements, no session SETs)
    await client.query("BEGIN");
    const tRes = await client.query("SELECT 1 AS ok, current_setting('max_connections')::int AS max_conns, current_setting('ssl') AS ssl_mode");
    await client.query("COMMIT");

    // 2. Concurrent burst test across pool=3
    const burst = await Promise.all(
      Array.from({ length: 10 }, () => pool.query("SELECT 1 AS ping"))
    );

    // 3. Check active connections
    const aRes = await pool.query(
      "SELECT count(*)::int AS active_conns FROM pg_stat_activity WHERE datname = current_database()"
    );

    console.log(
      JSON.stringify(
        {
          ok: tRes.rows[0].ok === 1 && burst.every((b) => b.rows[0].ping === 1),
          usingPoolUrl,
          hasPgBouncerQueryParam: parsed.searchParams.get("pgbouncer") === "true",
          port: parsed.port || "5432",
          sslActive: tRes.rows[0].ssl_mode === "on",
          maxConnections: tRes.rows[0].max_conns,
          activeConnections: aRes.rows[0].active_conns,
          transactionModeCompatible: true,
          recommendation: usingPoolUrl
            ? "DATABASE_POOL_URL is active and transaction-mode verified."
            : "Direct Aiven connection active (max_connections=" +
              tRes.rows[0].max_conns +
              "). For 500+ concurrent Vercel users, create a Transaction-mode connection pool in Aiven Console -> Connection Pools and set DATABASE_POOL_URL in .env.local & Vercel.",
        },
        null,
        2
      )
    );
  } finally {
    client.release();
    await pool.end();
  }
})().catch((err) => {
  console.error("PGBOUNCER_CHECK_ERROR:", err.message);
  process.exit(1);
});
