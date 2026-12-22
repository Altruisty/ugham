import fs from "fs";
import path from "path";
import crypto from "crypto";
import { pgPool as pool, runOnceInitialized } from "./pgPool";

const DATA_DIR = path.join(process.cwd(), "data");
const PASSWORDS_FILE = path.join(DATA_DIR, "portal_passwords.json");
const OTPS_FILE = path.join(DATA_DIR, "password_otps.json");

function ensureJsonFile<T>(filePath: string, fallback: T): T {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2), "utf-8");
    return fallback;
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf-8") || "null") ?? fallback;
  } catch {
    return fallback;
  }
}

function hashPassword(password: string, salt?: string): string {
  const usedSalt = salt || crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, usedSalt, 32).toString("hex");
  return `${usedSalt}:${derived}`;
}

function verifyPasswordHash(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 32);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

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
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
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
    } catch (err) {
      console.error("Postgres getStudentPasswordHash fallback:", err);
    }
  }
  const map = ensureJsonFile<Record<string, { hash: string; updatedAt: string }>>(PASSWORDS_FILE, {});
  return map[clean]?.hash || null;
}

export async function verifyStudentPassword(
  email: string,
  password: string
): Promise<{ valid: boolean; isDefault: boolean }> {
  const storedHash = await getStudentPasswordHash(email);
  if (storedHash) {
    return { valid: verifyPasswordHash(password, storedHash), isDefault: false };
  }
  const isDefaultMatch = password === "UGHAM2026" || password === "ugham2026";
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
    } catch (err) {
      console.error("Postgres setStudentPassword fallback:", err);
    }
  }

  const map = ensureJsonFile<Record<string, { hash: string; updatedAt: string }>>(PASSWORDS_FILE, {});
  map[clean] = { hash: passwordHash, updatedAt: now };
  fs.writeFileSync(PASSWORDS_FILE, JSON.stringify(map, null, 2), "utf-8");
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
    } catch (err) {
      console.error("Postgres listAllPasswordEntries fallback:", err);
    }
  }
  const map = ensureJsonFile<Record<string, { hash: string; updatedAt: string }>>(PASSWORDS_FILE, {});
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
    } catch (err) {
      console.error("Postgres deleteStudentPassword fallback:", err);
    }
  }
  const map = ensureJsonFile<Record<string, { hash: string; updatedAt: string }>>(PASSWORDS_FILE, {});
  delete map[clean];
  fs.writeFileSync(PASSWORDS_FILE, JSON.stringify(map, null, 2), "utf-8");
}

export async function createPasswordOtp(email: string, expiryMinutes = 10): Promise<{ otp: string; expiresAt: string }> {
  const clean = email.trim().toLowerCase();
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000).toISOString();
  const now = new Date().toISOString();

  if (pool) {
    try {
      await initAuthTables();
      await pool.query(
        `INSERT INTO password_otps (email, otp_code, expires_at, created_at)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (email) DO UPDATE SET otp_code = EXCLUDED.otp_code, expires_at = EXCLUDED.expires_at, created_at = EXCLUDED.created_at`,
        [clean, otp, expiresAt, now]
      );
    } catch (err) {
      console.error("Postgres createPasswordOtp fallback:", err);
    }
  }

  const map = ensureJsonFile<Record<string, { otp: string; expiresAt: string }>>(OTPS_FILE, {});
  map[clean] = { otp, expiresAt };
  fs.writeFileSync(OTPS_FILE, JSON.stringify(map, null, 2), "utf-8");

  return { otp, expiresAt };
}

export async function verifyPasswordOtp(
  email: string,
  otpInput: string,
  consume = false
): Promise<{ valid: boolean; error?: string }> {
  const clean = email.trim().toLowerCase();
  const cleanOtp = otpInput.trim();
  let rec: { otp: string; expiresAt: string } | null = null;

  if (pool) {
    try {
      await initAuthTables();
      const res = await pool.query(`SELECT otp_code, expires_at FROM password_otps WHERE email = $1`, [clean]);
      if (res.rows[0]) {
        rec = {
          otp: String(res.rows[0].otp_code),
          expiresAt: new Date(res.rows[0].expires_at).toISOString(),
        };
      }
    } catch (err) {
      console.error("Postgres verifyPasswordOtp fallback:", err);
    }
  }

  if (!rec) {
    const map = ensureJsonFile<Record<string, { otp: string; expiresAt: string }>>(OTPS_FILE, {});
    rec = map[clean] || null;
  }

  if (!rec) return { valid: false, error: "No OTP found for this email. Please request a new code." };
  if (Date.now() > new Date(rec.expiresAt).getTime()) {
    return { valid: false, error: "This OTP has expired. Please request a new code." };
  }
  if (rec.otp !== cleanOtp) {
    return { valid: false, error: "Invalid 6-digit OTP code. Please double-check and try again." };
  }

  if (consume) {
    if (pool) {
      try {
        await initAuthTables();
        await pool.query(`DELETE FROM password_otps WHERE email = $1`, [clean]);
      } catch {}
    }
    const map = ensureJsonFile<Record<string, { otp: string; expiresAt: string }>>(OTPS_FILE, {});
    delete map[clean];
    fs.writeFileSync(OTPS_FILE, JSON.stringify(map, null, 2), "utf-8");
  }

  return { valid: true };
}
