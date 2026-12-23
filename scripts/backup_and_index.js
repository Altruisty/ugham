/**
 * Safe Read-Only PostgreSQL Backup + Optional Non-Destructive Index Runner
 *
 * Usage:
 *   Backup only (read-only, zero changes):
 *     node scripts/backup_and_index.js
 *
 *   Backup + apply idempotent CREATE INDEX IF NOT EXISTS from scripts/add_indexes.sql:
 *     node scripts/backup_and_index.js --apply-indexes
 *
 * Never prints secrets, passwords, or personal data.
 */
const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");

function loadEnv() {
  const envPath = path.join(process.cwd(), ".env.local");
  const env = fs.readFileSync(envPath, "utf8");
  const out = {};
  for (const line of env.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq === -1) continue;
    out[t.slice(0, eq).trim()] = t.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
  }
  return out;
}

(async () => {
  const applyIndexes = process.argv.includes("--apply-indexes");
  const env = loadEnv();
  if (!env.DATABASE_URL) {
    throw new Error("DATABASE_URL missing in .env.local");
  }

  const pool = new Pool({
    connectionString: env.DATABASE_URL.split("?")[0].trim(),
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 10000,
  });

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupDir = path.join(process.cwd(), "backups");
  fs.mkdirSync(backupDir, { recursive: true });
  const backupFile = path.join(backupDir, `pg_backup_${stamp}.json`);

  const client = await pool.connect();
  try {
    await client.query("BEGIN READ ONLY");
    const tablesRes = await client.query(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename`
    );
    const snapshot = { createdAt: new Date().toISOString(), tables: {} };
    let totalRows = 0;
    for (const row of tablesRes.rows) {
      const tbl = row.tablename;
      const data = await client.query(`SELECT * FROM "public"."${tbl}"`);
      snapshot.tables[tbl] = data.rows;
      totalRows += data.rows.length;
    }
    await client.query("COMMIT");

    fs.writeFileSync(backupFile, JSON.stringify(snapshot), "utf8");
    const stat = fs.statSync(backupFile);
    // Verify backup parses back cleanly
    const verified = JSON.parse(fs.readFileSync(backupFile, "utf8"));
    const verifiedTables = Object.keys(verified.tables).length;
    console.log(
      `BACKUP_VERIFIED tables=${verifiedTables} rows=${totalRows} bytes=${stat.size} file=${path.basename(backupFile)}`
    );

    if (applyIndexes) {
      const sql = fs.readFileSync(path.join(__dirname, "add_indexes.sql"), "utf8");
      const stmts = sql
        .split(";")
        .map((s) => s.replace(/--.*$/gm, "").trim())
        .filter(Boolean);
      for (const s of stmts) {
        await client.query(s);
      }
      console.log(`INDEXES_APPLIED count=${stmts.length}`);
    }
  } finally {
    client.release();
    await pool.end();
  }
})().catch((err) => {
  console.error("BACKUP_ERROR:", err.message);
  process.exit(1);
});
