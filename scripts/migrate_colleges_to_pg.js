/**
 * One-time safe migration: import existing data/colleges_auth.json credentials
 * into PostgreSQL `college_credentials` with salted scrypt password hashes.
 *
 * Usage:
 *   Dry run (default, reads only):
 *     node scripts/migrate_colleges_to_pg.js
 *   Apply to target database (TEST DB first, then prod after backup):
 *     DATABASE_URL="postgres://..." node scripts/migrate_colleges_to_pg.js --apply
 *
 * Security: NEVER prints passwords or connection strings.
 */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { Pool } = require("pg");

const APPLY = process.argv.includes("--apply");
const AUTH_FILE = path.join(process.cwd(), "data", "colleges_auth.json");

function isScryptHash(stored) {
  if (!stored) return false;
  if (stored.startsWith("scrypt$")) {
    const parts = stored.split("$");
    return parts.length === 3 && parts[1].length >= 16 && parts[2].length === 64;
  }
  return false;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 32).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

async function main() {
  if (!fs.existsSync(AUTH_FILE)) {
    console.log("No data/colleges_auth.json found. Nothing to migrate.");
    return;
  }

  const raw = JSON.parse(fs.readFileSync(AUTH_FILE, "utf8"));
  if (!Array.isArray(raw) || raw.length === 0) {
    console.log("data/colleges_auth.json is empty. Nothing to migrate.");
    return;
  }

  console.log(`Found ${raw.length} college credential(s) in data/colleges_auth.json:`);
  for (const c of raw) {
    console.log(`  - college="${c.collegeName}", username="${c.username}", alreadyHashed=${isScryptHash(String(c.password || ""))}`);
  }

  if (!APPLY) {
    console.log("\nDRY RUN complete. No database changes made.");
    console.log("Re-run with --apply and target DATABASE_URL to import hashed rows.");
    return;
  }

  const conn = (process.env.DATABASE_URL || "").trim().replace(/^["']|["']$/g, "").split("?")[0];
  if (!conn) {
    console.error("ERROR: DATABASE_URL is required with --apply.");
    process.exit(1);
  }

  const pool = new Pool({
    connectionString: conn,
    ssl: { rejectUnauthorized: process.env.PG_SSL_REJECT_UNAUTHORIZED === "true" },
    max: 1,
  });

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS college_credentials (
        college_name VARCHAR(255) PRIMARY KEY,
        username VARCHAR(120) UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        contact_email VARCHAR(180) DEFAULT '',
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    let inserted = 0;
    let skipped = 0;
    for (const c of raw) {
      const passwordHash = isScryptHash(String(c.password || ""))
        ? String(c.password)
        : hashPassword(String(c.password || ""));
      const res = await pool.query(
        `INSERT INTO college_credentials (college_name, username, password_hash, contact_email, updated_at)
         VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
         ON CONFLICT (college_name) DO NOTHING`,
        [
          String(c.collegeName).trim(),
          String(c.username).trim().toLowerCase(),
          passwordHash,
          String(c.contactEmail || "").trim(),
        ]
      );
      if (res.rowCount > 0) inserted += 1;
      else skipped += 1;
    }

    console.log(`\nMigration applied: inserted=${inserted}, skipped(existing)=${skipped}`);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Migration error:", err.message);
  process.exit(1);
});
