import fs from "fs";
import path from "path";
import crypto from "crypto";
import { pgPool as pool, runOnceInitialized } from "./pgPool";
import { hashPassword, verifyPassword, safeCompare } from "./password";

const DATA_DIR = path.join(process.cwd(), "data");
const PASSWORDS_FILE = path.join(DATA_DIR, "portal_passwords.json");
const OTPS_FILE = path.join(DATA_DIR, "password_otps.json");
const MAX_OTP_ATTEMPTS = 5;
const IS_PROD = process.env.NODE_ENV === "production";

function readJsonFile<T>(filePath: string, fallback: T): T {
  if (IS_PROD) return fallback;
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, "utf-8") || "null") ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJsonFile<T>(filePath: string, data: T): void {
  if (IS_PROD) return;
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  } catch {}
}

type OtpRecord = { otp: string; expiresAt: string; attempts: number };

async function initAuthTables() {
  if (!pool) return;
  return runOnceInitialized("portal_auth_tables_init", async () => {
    const client = await pool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS portal_passwords (
          email VARCHAR(180) PRIMARY KEY,
          password_hash TEXT NOT NULL,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);
      await client.query(`
        CREATE TABLE IF NOT EXISTS password_otps (
          email VARCHAR(180) PRIMARY KEY,
          otp_code VARCHAR(10) NOT NULL,
          expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
          attempts INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);
      await client.query(`
        ALTER TABLE password_otps
        ADD COLUMN IF NOT EXISTS attempts INTEGER NOT NULL DEFAULT 0;
      `);
    } finally {
      client.release();
    }
  });
}

export async function getStudentPasswordHash(email: string): Promise<string | null> {
  const clean = email.trim().toLowerCase();
  if (pool) {
    try {
      await initAuthTables();
      const res = await pool.query(`SELECT password_hash FROM portal_passwords WHERE email = $1`, [clean]);
      if (res.rows[0]?.password_hash) return res.rows[0].password_hash;
      return null;
    } catch (err) {
      console.error("Postgres getStudentPasswordHash error:", err);
      if (IS_PROD) throw err;
    }
  }
  const map = readJsonFile<Record<string, { hash: string; updatedAt: string }>>(PASSWORDS_FILE, {});
  return map[clean]?.hash || null;
}

export async function verifyStudentPassword(
  email: string,
  password: string
): Promise<{ valid: boolean; isDefault: boolean }> {
  const storedHash = await getStudentPasswordHash(email);
  if (storedHash) {
    const check = verifyPassword(password, storedHash);
    if (check.valid && check.needsRehash) {
      try {
        await setStudentPassword(email, password);
      } catch {}
    }
    return { valid: check.valid, isDefault: false };
  }
  const isDefaultMatch = safeCompare(password, "UGHAM2026") || safeCompare(password, "ugham2026");
  return { valid: isDefaultMatch, isDefault: isDefaultMatch };
}

export async function setStudentPassword(email: string, newPassword: string): Promise<void> {
  const clean = email.trim().toLowerCase();
  const passwordHash = hashPassword(newPassword);
  const now = new Date().toISOString();

  if (pool) {
    try {
      await initAuthTables();
      await pool.query(
        `INSERT INTO portal_passwords (email, password_hash, updated_at)
         VALUES ($1, $2, $3)
         ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, updated_at = EXCLUDED.updated_at`,
        [clean, passwordHash, now]
      );
      return;
    } catch (err) {
      console.error("Postgres setStudentPassword error:", err);
      if (IS_PROD) throw err;
    }
  }

  const map = readJsonFile<Record<string, { hash: string; updatedAt: string }>>(PASSWORDS_FILE, {});
  map[clean] = { hash: passwordHash, updatedAt: now };
  writeJsonFile(PASSWORDS_FILE, map);
}

export async function listAllPasswordEntries(): Promise<Array<{ email: string; updatedAt: string }>> {
  const out = new Map<string, string>();
  if (pool) {
    try {
      await initAuthTables();
      const res = await pool.query(`SELECT email, updated_at FROM portal_passwords ORDER BY updated_at DESC`);
      for (const r of res.rows) {
        out.set(String(r.email).toLowerCase(), new Date(r.updated_at).toISOString());
      }
      if (IS_PROD) {
        return Array.from(out.entries()).map(([email, updatedAt]) => ({ email, updatedAt }));
      }
    } catch (err) {
      console.error("Postgres listAllPasswordEntries error:", err);
      if (IS_PROD) throw err;
    }
  }
  const map = readJsonFile<Record<string, { hash: string; updatedAt: string }>>(PASSWORDS_FILE, {});
  for (const [k, v] of Object.entries(map)) {
    if (!out.has(k)) out.set(k.toLowerCase(), v.updatedAt || "");
  }
  return Array.from(out.entries()).map(([email, updatedAt]) => ({ email, updatedAt }));
}

export async function deleteStudentPassword(email: string): Promise<void> {
  const clean = email.trim().toLowerCase();
  if (pool) {
    try {
      await initAuthTables();
      await pool.query(`DELETE FROM portal_passwords WHERE email = $1`, [clean]);
      await pool.query(`DELETE FROM password_otps WHERE email = $1`, [clean]);
      if (IS_PROD) return;
    } catch (err) {
      console.error("Postgres deleteStudentPassword error:", err);
      if (IS_PROD) throw err;
    }
  }
  const map = readJsonFile<Record<string, { hash: string; updatedAt: string }>>(PASSWORDS_FILE, {});
  delete map[clean];
  writeJsonFile(PASSWORDS_FILE, map);
}

export async function createPasswordOtp(email: string, expiryMinutes = 10): Promise<{ otp: string; expiresAt: string }> {
  const clean = email.trim().toLowerCase();
  const otp = String(crypto.randomInt(100000, 1000000));
  const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000).toISOString();
  const now = new Date().toISOString();

  if (pool) {
    try {
      await initAuthTables();
      await pool.query(
        `INSERT INTO password_otps (email, otp_code, expires_at, attempts, created_at)
         VALUES ($1, $2, $3, 0, $4)
         ON CONFLICT (email) DO UPDATE SET otp_code = EXCLUDED.otp_code, expires_at = EXCLUDED.expires_at, attempts = 0, created_at = EXCLUDED.created_at`,
        [clean, otp, expiresAt, now]
      );
      return { otp, expiresAt };
    } catch (err) {
      console.error("Postgres createPasswordOtp error:", err);
      if (IS_PROD) throw err;
    }
  }

  const map = readJsonFile<Record<string, OtpRecord>>(OTPS_FILE, {});
  map[clean] = { otp, expiresAt, attempts: 0 };
  writeJsonFile(OTPS_FILE, map);

  return { otp, expiresAt };
}

async function deleteOtpRecord(clean: string): Promise<void> {
  if (pool) {
    try {
      await initAuthTables();
      await pool.query(`DELETE FROM password_otps WHERE email = $1`, [clean]);
      if (IS_PROD) return;
    } catch {}
  }
  const map = readJsonFile<Record<string, OtpRecord>>(OTPS_FILE, {});
  delete map[clean];
  writeJsonFile(OTPS_FILE, map);
}

async function incrementOtpAttempts(clean: string, currentAttempts: number): Promise<number> {
  const next = currentAttempts + 1;
  if (pool) {
    try {
      await initAuthTables();
      if (next >= MAX_OTP_ATTEMPTS) {
        await pool.query(`DELETE FROM password_otps WHERE email = $1`, [clean]);
      } else {
        await pool.query(`UPDATE password_otps SET attempts = attempts + 1 WHERE email = $1`, [clean]);
      }
      return next;
    } catch {}
  }
  const map = readJsonFile<Record<string, OtpRecord>>(OTPS_FILE, {});
  if (map[clean]) {
    if (next >= MAX_OTP_ATTEMPTS) {
      delete map[clean];
    } else {
      map[clean].attempts = next;
    }
    writeJsonFile(OTPS_FILE, map);
  }
  return next;
}

export async function verifyPasswordOtp(
  email: string,
  otpInput: string,
  consume = false
): Promise<{ valid: boolean; error?: string }> {
  const clean = email.trim().toLowerCase();
  const cleanOtp = otpInput.trim();
  let rec: OtpRecord | null = null;

  if (pool) {
    try {
      await initAuthTables();
      const res = await pool.query(
        `SELECT otp_code, expires_at, COALESCE(attempts, 0) AS attempts FROM password_otps WHERE email = $1`,
        [clean]
      );
      if (res.rows[0]) {
        rec = {
          otp: String(res.rows[0].otp_code),
          expiresAt: new Date(res.rows[0].expires_at).toISOString(),
          attempts: Number(res.rows[0].attempts || 0),
        };
      }
    } catch (err) {
      console.error("Postgres verifyPasswordOtp error:", err);
      if (IS_PROD) return { valid: false, error: "Verification service temporarily unavailable." };
    }
  }

  if (!rec && !IS_PROD) {
    const map = readJsonFile<Record<string, OtpRecord>>(OTPS_FILE, {});
    const found = map[clean];
    if (found) rec = { otp: found.otp, expiresAt: found.expiresAt, attempts: Number(found.attempts || 0) };
  }

  if (!rec) return { valid: false, error: "No OTP found for this email. Please request a new code." };
  if (Date.now() > new Date(rec.expiresAt).getTime()) {
    await deleteOtpRecord(clean);
    return { valid: false, error: "This OTP has expired. Please request a new code." };
  }
  if (rec.attempts >= MAX_OTP_ATTEMPTS) {
    await deleteOtpRecord(clean);
    return { valid: false, error: "Too many invalid attempts. Please request a new OTP code." };
  }
  if (!safeCompare(rec.otp, cleanOtp)) {
    const attemptsNow = await incrementOtpAttempts(clean, rec.attempts);
    const left = Math.max(0, MAX_OTP_ATTEMPTS - attemptsNow);
    if (left === 0) {
      return { valid: false, error: "Too many invalid attempts. This OTP has been invalidated — please request a new code." };
    }
    return { valid: false, error: `Invalid 6-digit OTP code. ${left} attempt${left === 1 ? "" : "s"} remaining.` };
  }

  if (consume) {
    await deleteOtpRecord(clean);
  }

  return { valid: true };
}
