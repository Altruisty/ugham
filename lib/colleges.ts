import path from "path";
import { pgPool as pool, runOnceInitialized } from "./pgPool";
import { safeReadJson, safeWriteJson } from "./safeFs";

const DATA_DIR = path.join(process.cwd(), "data");
const COLLEGES_FILE = path.join(DATA_DIR, "colleges.json");

import { DEFAULT_COLLEGES } from "./constants";
export { DEFAULT_COLLEGES };

function ensureCollegesFile(): string[] {
  const parsed = safeReadJson<string[]>(COLLEGES_FILE, []);
  if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  safeWriteJson(COLLEGES_FILE, DEFAULT_COLLEGES);
  return [...DEFAULT_COLLEGES];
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
      // Seed default colleges if empty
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
      const res = await pool.query(
        "SELECT name FROM admin_colleges ORDER BY name ASC"
      );
      if (res.rows.length > 0) {
        return res.rows.map((r) => r.name);
      }
    } catch (err) {
      console.error("Postgres getColleges error, fallback to local:", err);
    }
  }
  return ensureCollegesFile().sort();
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
      console.error("Postgres addCollege error, saving local:", err);
    }
  }

  const current = ensureCollegesFile();
  if (!current.includes(trimmed)) {
    current.push(trimmed);
    current.sort();
    safeWriteJson(COLLEGES_FILE, current);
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
      console.error("Postgres deleteCollege error, removing local:", err);
    }
  }

  let current = ensureCollegesFile();
  current = current.filter((c) => c !== trimmed);
  safeWriteJson(COLLEGES_FILE, current);
  return current;
}

export interface CollegeCredential {
  collegeName: string;
  username: string;
  password: string;
  contactEmail?: string;
  updatedAt?: string;
}

const COLLEGE_AUTH_FILE = path.join(DATA_DIR, "colleges_auth.json");

export function getCollegeCredentials(): CollegeCredential[] {
  const initial: CollegeCredential[] = [
    {
      collegeName: "Indian Institute of Technology (IIT) Madras",
      username: "iit-madras",
      password: "IITM@2026",
      contactEmail: "dean.academics@iitm.ac.in",
      updatedAt: new Date().toISOString(),
    },
    {
      collegeName: "National Institute of Technology (NIT) Trichy",
      username: "nit-trichy",
      password: "NITT@2026",
      contactEmail: "studentaffairs@nitt.edu",
      updatedAt: new Date().toISOString(),
    },
    {
      collegeName: "Anna University (CEG Campus)",
      username: "anna-univ",
      password: "ANNA@2026",
      contactEmail: "hod.events@annauniv.edu",
      updatedAt: new Date().toISOString(),
    },
    {
      collegeName: "PSG College of Technology",
      username: "psg-tech",
      password: "PSG@2026",
      contactEmail: "innovation@psgtech.ac.in",
      updatedAt: new Date().toISOString(),
    },
  ];
  const parsed = safeReadJson<CollegeCredential[]>(COLLEGE_AUTH_FILE, []);
  if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  safeWriteJson(COLLEGE_AUTH_FILE, initial);
  return initial;
}

export function saveCollegeCredential(cred: CollegeCredential): CollegeCredential[] {
  const current = getCollegeCredentials();
  const existingIdx = current.findIndex(
    (c) =>
      c.collegeName.toLowerCase() === cred.collegeName.toLowerCase() ||
      c.username.toLowerCase() === cred.username.toLowerCase()
  );
  if (existingIdx >= 0) {
    current[existingIdx] = { ...current[existingIdx], ...cred, updatedAt: new Date().toISOString() };
  } else {
    current.push({ ...cred, updatedAt: new Date().toISOString() });
  }
  safeWriteJson(COLLEGE_AUTH_FILE, current);
  return current;
}

export function deleteCollegeCredential(collegeName: string): CollegeCredential[] {
  const current = getCollegeCredentials();
  const filtered = current.filter(
    (c) => c.collegeName.toLowerCase() !== collegeName.trim().toLowerCase()
  );
  safeWriteJson(COLLEGE_AUTH_FILE, filtered);
  return filtered;
}
