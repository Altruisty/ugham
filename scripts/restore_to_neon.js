/**
 * Restore latest verified PostgreSQL JSON backup into Neon PostgreSQL (Non-Destructive & Idempotent).
 *
 * 1. Creates all 17 tables if they don't exist yet.
 * 2. Inserts every row from the latest backups/pg_backup_*.json using ON CONFLICT DO NOTHING
 *    (zero existing data deleted or overwritten).
 * 3. Applies all 25 performance indexes from scripts/add_indexes.sql (CREATE INDEX IF NOT EXISTS).
 * 4. Verifies row counts per table and never prints passwords, URLs, or personal user data.
 *
 * Usage:
 *   node scripts/restore_to_neon.js             # dry-run verification only
 *   node scripts/restore_to_neon.js --apply     # create tables, restore rows & add indexes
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

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS public.admin_colleges (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.app_meta (
  key VARCHAR(120) PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.college_credentials (
  college_name VARCHAR(255) PRIMARY KEY,
  username VARCHAR(120) UNIQUE NOT NULL,
  password VARCHAR(160) NOT NULL,
  contact_email VARCHAR(180),
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.email_dispatches (
  id VARCHAR(120) PRIMARY KEY,
  provider VARCHAR(30) NOT NULL DEFAULT 'brevo',
  recipient_email VARCHAR(255) NOT NULL,
  recipient_name VARCHAR(255) DEFAULT '',
  subject VARCHAR(500) NOT NULL,
  mail_type VARCHAR(150) DEFAULT '',
  event_name VARCHAR(255) DEFAULT '',
  team_name VARCHAR(255) DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'sent',
  message_id VARCHAR(255) DEFAULT '',
  error_text TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.event_editions (
  slug VARCHAR(80) PRIMARY KEY,
  series VARCHAR(60) NOT NULL,
  edition_number INT NOT NULL,
  title VARCHAR(180) NOT NULL,
  badge_text VARCHAR(160),
  tagline VARCHAR(255),
  description TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  pricing_mode VARCHAR(30) NOT NULL DEFAULT 'flat_team',
  fee_amount INT NOT NULL DEFAULT 199,
  team_size_min INT NOT NULL DEFAULT 2,
  team_size_max INT NOT NULL DEFAULT 3,
  tracks JSONB DEFAULT '[]'::jsonb,
  domains JSONB DEFAULT '[]'::jsonb,
  whatsapp_link TEXT,
  schedule_note VARCHAR(255),
  rounds JSONB DEFAULT '[]'::jsonb,
  metadata JSONB DEFAULT '{}'::jsonb,
  registration_closed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.event_registrations (
  id VARCHAR(64) PRIMARY KEY,
  event_name VARCHAR(80) NOT NULL,
  track VARCHAR(80),
  team_category VARCHAR(80),
  team_code VARCHAR(40),
  problem_statement TEXT,
  domain VARCHAR(120) NOT NULL,
  team_name VARCHAR(150) NOT NULL,
  leader_name VARCHAR(150) NOT NULL,
  leader_email VARCHAR(150) NOT NULL,
  mobile VARCHAR(40),
  college_name VARCHAR(255),
  year_of_study VARCHAR(40),
  department VARCHAR(120),
  team_size INT NOT NULL,
  amount_paid INT NOT NULL,
  payment_id VARCHAR(120),
  members JSONB NOT NULL DEFAULT '[]'::jsonb,
  custom_fields JSONB,
  email_status VARCHAR(30) DEFAULT 'pending',
  round_status VARCHAR(150),
  published_round_status VARCHAR(150),
  internship_selected BOOLEAN DEFAULT FALSE,
  internship_reason TEXT,
  jury_feedback TEXT,
  is_past_event BOOLEAN DEFAULT FALSE,
  certificate_issued BOOLEAN DEFAULT FALSE,
  certificate_title VARCHAR(200),
  certificate_issued_at TIMESTAMPTZ,
  round_submissions JSONB,
  checkin_id VARCHAR(64),
  attendance_checked_in BOOLEAN DEFAULT FALSE,
  attendance_checked_in_at TIMESTAMPTZ,
  present_members JSONB DEFAULT '[]'::jsonb,
  presentation_schedule JSONB,
  refund_status VARCHAR(30),
  refund_upi VARCHAR(120),
  refund_reason VARCHAR(200),
  refund_notes TEXT,
  refund_requested_at TIMESTAMPTZ,
  refund_payment_method VARCHAR(80),
  refund_reference VARCHAR(120),
  refund_amount INT,
  refunded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.jury_credentials (
  id VARCHAR(64) PRIMARY KEY,
  event_slug VARCHAR(120) NOT NULL,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(180) NOT NULL DEFAULT '',
  username VARCHAR(120) NOT NULL UNIQUE,
  password VARCHAR(160) NOT NULL,
  specialization VARCHAR(180) NOT NULL DEFAULT 'Technical & Innovation Panel',
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.password_otps (
  email VARCHAR(180) PRIMARY KEY,
  otp_code VARCHAR(10) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.pending_registrations (
  order_id VARCHAR(120) PRIMARY KEY,
  amount_paise INT NOT NULL,
  currency VARCHAR(10) NOT NULL DEFAULT 'INR',
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status VARCHAR(30) NOT NULL DEFAULT 'pending',
  registration_id VARCHAR(64),
  payment_id VARCHAR(120),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.portal_passwords (
  email VARCHAR(180) PRIMARY KEY,
  password_hash TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.refund_requests (
  id VARCHAR(64) PRIMARY KEY,
  registration_id VARCHAR(64) NOT NULL,
  team_name VARCHAR(150) NOT NULL,
  event_name VARCHAR(80) NOT NULL,
  leader_name VARCHAR(150) NOT NULL,
  leader_email VARCHAR(150) NOT NULL,
  mobile VARCHAR(40),
  college_name VARCHAR(255),
  original_payment_id VARCHAR(120),
  amount INT NOT NULL,
  reason VARCHAR(200) NOT NULL,
  notes TEXT,
  upi_id VARCHAR(120) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'pending',
  payment_method VARCHAR(80),
  reference_id VARCHAR(120),
  requested_by VARCHAR(30) NOT NULL DEFAULT 'student',
  requested_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  processed_at TIMESTAMPTZ,
  email_sent BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS public.student_feedback (
  id VARCHAR(64) PRIMARY KEY,
  user_name VARCHAR(150) NOT NULL,
  user_email VARCHAR(180) NOT NULL,
  phone VARCHAR(40) NOT NULL DEFAULT '',
  college_name VARCHAR(255) NOT NULL DEFAULT '',
  activity_type VARCHAR(80) NOT NULL DEFAULT 'Event',
  event_slug VARCHAR(120) NOT NULL DEFAULT 'general',
  event_name VARCHAR(200) NOT NULL DEFAULT '',
  rating INT NOT NULL DEFAULT 5,
  category VARCHAR(120) NOT NULL DEFAULT 'Overall Experience',
  comment TEXT NOT NULL DEFAULT '',
  answers JSONB DEFAULT '{}'::jsonb,
  follow_up_status VARCHAR(40) NOT NULL DEFAULT 'Not Contacted',
  admin_notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.student_profiles (
  email VARCHAR(180) PRIMARY KEY,
  profile_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.student_reviews (
  id VARCHAR(64) PRIMARY KEY,
  user_name VARCHAR(150) NOT NULL,
  user_email VARCHAR(180) NOT NULL,
  phone VARCHAR(40) NOT NULL DEFAULT '',
  college_name VARCHAR(255) NOT NULL DEFAULT '',
  event_slug VARCHAR(120) NOT NULL DEFAULT 'general',
  event_name VARCHAR(200) NOT NULL DEFAULT '',
  rating INT NOT NULL DEFAULT 5,
  headline VARCHAR(200) NOT NULL DEFAULT '',
  comment TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.support_queries (
  id VARCHAR(64) PRIMARY KEY,
  user_name VARCHAR(150) NOT NULL,
  user_email VARCHAR(150) NOT NULL,
  college_name VARCHAR(255) NOT NULL DEFAULT '',
  event_slug VARCHAR(120) NOT NULL DEFAULT '',
  event_name VARCHAR(200) NOT NULL DEFAULT '',
  category VARCHAR(100) NOT NULL DEFAULT 'General Inquiry',
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  solved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.team_invites (
  id VARCHAR(64) PRIMARY KEY,
  registration_id VARCHAR(64) NOT NULL,
  team_code VARCHAR(40) NOT NULL,
  team_name VARCHAR(150) NOT NULL,
  event_name VARCHAR(80) NOT NULL,
  type VARCHAR(20) NOT NULL DEFAULT 'invite',
  from_email VARCHAR(150) NOT NULL,
  from_name VARCHAR(150) NOT NULL,
  target_email VARCHAR(150) NOT NULL,
  target_name VARCHAR(150) NOT NULL,
  target_phone VARCHAR(40),
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.volunteer_credentials (
  id VARCHAR(64) PRIMARY KEY,
  event_slug VARCHAR(120) NOT NULL,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(180) NOT NULL DEFAULT '',
  username VARCHAR(120) NOT NULL UNIQUE,
  password VARCHAR(160) NOT NULL,
  role_label VARCHAR(120) NOT NULL DEFAULT 'Registration & Check-In Desk',
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
`;

(async () => {
  const apply = process.argv.includes("--apply");
  const backupDir = path.join(process.cwd(), "backups");
  if (!fs.existsSync(backupDir)) throw new Error("backups/ folder not found.");
  const files = fs
    .readdirSync(backupDir)
    .filter((f) => f.startsWith("pg_backup_") && f.endsWith(".json"))
    .sort()
    .reverse();
  if (!files.length) throw new Error("No pg_backup_*.json file found in backups/.");
  const latestFile = path.join(backupDir, files[0]);
  const backup = JSON.parse(fs.readFileSync(latestFile, "utf8"));
  const tableNames = Object.keys(backup.tables || {});
  const totalBackupRows = tableNames.reduce((s, t) => s + (backup.tables[t]?.length || 0), 0);

  if (!apply) {
    console.log(
      JSON.stringify({
        mode: "dry-run",
        backupFile: files[0],
        tables: tableNames.length,
        rows: totalBackupRows,
      })
    );
    return;
  }

  const env = loadEnv();
  const dbUrl = (env.DATABASE_URL || "").trim();
  if (!dbUrl) throw new Error("DATABASE_URL is missing in .env.local.");
  const parsed = new URL(dbUrl);
  if (!parsed.hostname.includes("neon.tech")) {
    throw new Error(`Refusing to run: DATABASE_URL host (${parsed.hostname}) is not a Neon (*.neon.tech) database.`);
  }

  const pool = new Pool({
    connectionString: dbUrl.split("?")[0].trim(),
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 10000,
    query_timeout: 15000,
  });

  const client = await pool.connect();
  try {
    // 1. Create schema
    await client.query(SCHEMA_SQL);

    // 2. Restore rows idempotently (never deletes existing data)
    let insertedSummary = {};
    for (const tbl of tableNames) {
      const rows = backup.tables[tbl] || [];
      if (rows.length === 0) {
        insertedSummary[tbl] = 0;
        continue;
      }
      // Inspect target table column types so JSON/JSONB columns serialize properly
      const colInfo = await client.query(
        `SELECT column_name, data_type FROM information_schema.columns WHERE table_schema='public' AND table_name=$1`,
        [tbl]
      );
      const validCols = new Set(colInfo.rows.map((r) => r.column_name));
      const jsonCols = new Set(
        colInfo.rows.filter((r) => r.data_type === "json" || r.data_type === "jsonb").map((r) => r.column_name)
      );

      let count = 0;
      for (const row of rows) {
        const cols = Object.keys(row).filter((c) => validCols.has(c));
        if (!cols.length) continue;
        const vals = cols.map((c) => {
          const v = row[c];
          if (v === null || v === undefined) return null;
          if (jsonCols.has(c)) return typeof v === "string" ? v : JSON.stringify(v);
          return v;
        });
        const placeholders = cols.map((_, idx) => `$${idx + 1}`).join(",");
        const colList = cols.map((c) => `"${c}"`).join(",");
        const res = await client.query(
          `INSERT INTO "public"."${tbl}" (${colList}) VALUES (${placeholders}) ON CONFLICT DO NOTHING`,
          vals
        );
        count += res.rowCount || 0;
      }
      insertedSummary[tbl] = count;
    }

    // 3. Apply non-destructive performance indexes
    const idxSqlPath = path.join(__dirname, "add_indexes.sql");
    let indexesApplied = 0;
    if (fs.existsSync(idxSqlPath)) {
      const sql = fs.readFileSync(idxSqlPath, "utf8");
      const stmts = sql
        .split(";")
        .map((s) => s.replace(/--.*$/gm, "").trim())
        .filter(Boolean);
      for (const stmt of stmts) {
        await client.query(stmt);
        indexesApplied++;
      }
    }

    // 4. Verify live row counts
    const verifyCounts = {};
    for (const tbl of tableNames) {
      const c = await client.query(`SELECT count(*)::int AS c FROM "public"."${tbl}"`);
      verifyCounts[tbl] = c.rows[0].c;
    }

    console.log(
      JSON.stringify(
        {
          mode: "apply",
          provider: "Neon PostgreSQL",
          backupFile: files[0],
          tablesRestored: tableNames.length,
          indexesApplied,
          insertedRowsByTable: insertedSummary,
          verifiedCountsByTable: verifyCounts,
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
  console.error("NEON_RESTORE_ERROR:", err.message);
  process.exit(1);
});
