import fs from "fs";
import path from "path";
import { pgPool as pool, runOnceInitialized } from "./pgPool";
import { hashPassword, verifyPassword, isScryptHash } from "./password";
import { DEFAULT_COLLEGES } from "./constants";

export { DEFAULT_COLLEGES };

const DATA_DIR = path.join(process.cwd(), "data");
const COLLEGES_FILE = path.join(DATA_DIR, "colleges.json");
const COLLEGE_AUTH_FILE = path.join(DATA_DIR, "colleges_auth.json");
const IS_PROD = process.env.NODE_ENV === "production";

function readCollegesFile(): string[] {
  if (IS_PROD) return [...DEFAULT_COLLEGES];
  try {
    if (!fs.existsSync(COLLEGES_FILE)) return [...DEFAULT_COLLEGES];
    const parsed = JSON.parse(fs.readFileSync(COLLEGES_FILE, "utf-8"));
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {}
  return [...DEFAULT_COLLEGES];
}

function writeCollegesFile(list: string[]): void {
  if (IS_PROD) return;
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(COLLEGES_FILE, JSON.stringify(list, null, 2), "utf-8");
  } catch {}
}

async function initCollegesTable() {
  if (!pool) return;
  return runOnceInitialized("admin_colleges_init", async () => {
    const client = await pool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS admin_colleges (
          id SERIAL PRIMARY KEY,
          name VARCHAR(255) UNIQUE NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);
      await client.query(`
        CREATE TABLE IF NOT EXISTS college_credentials (
          college_name VARCHAR(255) PRIMARY KEY,
          username VARCHAR(120) UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          contact_email VARCHAR(180) DEFAULT '',
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);
      const countRes = await client.query("SELECT COUNT(*) FROM admin_colleges");
      if (parseInt(countRes.rows[0].count, 10) === 0) {
        for (const col of DEFAULT_COLLEGES) {
          await client.query(
            "INSERT INTO admin_colleges (name) VALUES ($1) ON CONFLICT (name) DO NOTHING",
            [col]
          );
        }
      }
    } finally {
      client.release();
    }
  }).catch((err) => {
    console.warn("Colleges table init warning:", err?.message || err);
    throw err;
  });
}

export async function getColleges(): Promise<string[]> {
  if (pool) {
    try {
      await initCollegesTable();
      const res = await pool.query("SELECT name FROM admin_colleges ORDER BY name ASC");
      if (res.rows.length > 0) return res.rows.map((r) => r.name);
      return [];
    } catch (err) {
      console.error("Postgres getColleges error:", err);
      if (IS_PROD) throw err;
    }
  }
  return readCollegesFile().sort();
}

export async function addCollege(collegeName: string): Promise<string[]> {
  const trimmed = collegeName.trim();
  if (!trimmed) throw new Error("College name cannot be empty");

  if (pool) {
    try {
      await initCollegesTable();
      await pool.query(
        "INSERT INTO admin_colleges (name) VALUES ($1) ON CONFLICT (name) DO NOTHING",
        [trimmed]
      );
      return await getColleges();
    } catch (err) {
      console.error("Postgres addCollege error:", err);
      if (IS_PROD) throw err;
    }
  }

  const current = readCollegesFile();
  if (!current.includes(trimmed)) {
    current.push(trimmed);
    current.sort();
    writeCollegesFile(current);
  }
  return current;
}

export async function deleteCollege(collegeName: string): Promise<string[]> {
  const trimmed = collegeName.trim();
  if (!trimmed) return await getColleges();

  if (pool) {
    try {
      await initCollegesTable();
      await pool.query("DELETE FROM admin_colleges WHERE name = $1", [trimmed]);
      return await getColleges();
    } catch (err) {
      console.error("Postgres deleteCollege error:", err);
      if (IS_PROD) throw err;
    }
  }

  const current = readCollegesFile().filter((c) => c !== trimmed);
  writeCollegesFile(current);
  return current;
}

export interface CollegeCredential {
  collegeName: string;
  username: string;
  password: string;
  contactEmail?: string;
  updatedAt?: string;
}

function readLocalCollegeCreds(): CollegeCredential[] {
  if (IS_PROD) return [];
  try {
    if (!fs.existsSync(COLLEGE_AUTH_FILE)) return [];
    const raw = JSON.parse(fs.readFileSync(COLLEGE_AUTH_FILE, "utf-8"));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function writeLocalCollegeCreds(list: CollegeCredential[]): void {
  if (IS_PROD) return;
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(COLLEGE_AUTH_FILE, JSON.stringify(list, null, 2), "utf-8");
  } catch {}
}

export async function getCollegeCredentials(): Promise<CollegeCredential[]> {
  if (pool) {
    try {
      await initCollegesTable();
      const res = await pool.query(
        `SELECT college_name, username, password_hash, contact_email, updated_at FROM college_credentials ORDER BY college_name ASC`
      );
      return res.rows.map((r) => ({
        collegeName: r.college_name,
        username: r.username,
        password: r.password_hash,
        contactEmail: r.contact_email || "",
        updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : "",
      }));
    } catch (err) {
      console.error("Postgres getCollegeCredentials error:", err);
      if (IS_PROD) throw err;
    }
  }
  return readLocalCollegeCreds();
}

export async function saveCollegeCredential(cred: CollegeCredential): Promise<CollegeCredential[]> {
  const rawPass = cred.password.trim();
  const storedHash = isScryptHash(rawPass) ? rawPass : hashPassword(rawPass);
  const now = new Date().toISOString();

  if (pool) {
    try {
      await initCollegesTable();
      await pool.query(
        `INSERT INTO college_credentials (college_name, username, password_hash, contact_email, updated_at)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (college_name) DO UPDATE SET
           username = EXCLUDED.username,
           password_hash = EXCLUDED.password_hash,
           contact_email = EXCLUDED.contact_email,
           updated_at = EXCLUDED.updated_at`,
        [cred.collegeName.trim(), cred.username.trim().toLowerCase(), storedHash, (cred.contactEmail || "").trim(), now]
      );
      return await getCollegeCredentials();
    } catch (err) {
      console.error("Postgres saveCollegeCredential error:", err);
      if (IS_PROD) throw err;
    }
  }

  const current = readLocalCollegeCreds();
  const saved: CollegeCredential = {
    collegeName: cred.collegeName.trim(),
    username: cred.username.trim().toLowerCase(),
    password: storedHash,
    contactEmail: cred.contactEmail?.trim() || "",
    updatedAt: now,
  };
  const existingIdx = current.findIndex(
    (c) =>
      c.collegeName.toLowerCase() === saved.collegeName.toLowerCase() ||
      c.username.toLowerCase() === saved.username.toLowerCase()
  );
  if (existingIdx >= 0) {
    current[existingIdx] = { ...current[existingIdx], ...saved };
  } else {
    current.push(saved);
  }
  writeLocalCollegeCreds(current);
  return current;
}

export async function deleteCollegeCredential(collegeName: string): Promise<CollegeCredential[]> {
  const clean = collegeName.trim();
  if (pool) {
    try {
      await initCollegesTable();
      await pool.query(`DELETE FROM college_credentials WHERE LOWER(college_name) = LOWER($1)`, [clean]);
      return await getCollegeCredentials();
    } catch (err) {
      console.error("Postgres deleteCollegeCredential error:", err);
      if (IS_PROD) throw err;
    }
  }
  const filtered = readLocalCollegeCreds().filter(
    (c) => c.collegeName.toLowerCase() !== clean.toLowerCase()
  );
  writeLocalCollegeCreds(filtered);
  return filtered;
}

export async function authenticateCollege(
  username: string,
  password: string
): Promise<CollegeCredential | null> {
  const cleanUser = username.trim().toLowerCase();
  const cleanPass = password.trim();
  const credentials = await getCollegeCredentials();
  const matched = credentials.find(
    (c) =>
      c.username.toLowerCase() === cleanUser ||
      (c.contactEmail && c.contactEmail.toLowerCase() === cleanUser) ||
      c.collegeName.toLowerCase() === cleanUser
  );
  if (!matched) return null;

  const check = verifyPassword(cleanPass, matched.password);
  if (!check.valid) return null;

  if (check.needsRehash) {
    try {
      await saveCollegeCredential({ ...matched, password: cleanPass });
    } catch {}
  }

  return matched;
}
