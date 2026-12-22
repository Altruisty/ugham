import fs from "fs";
import path from "path";
import { pgPool as pool, runOnceInitialized } from "./pgPool";

const DATA_DIR = path.join(process.cwd(), "data");
const JURIES_FILE = path.join(DATA_DIR, "jury_credentials.json");

export interface JuryCredentialRecord {
  id: string;
  eventSlug: string;
  name: string;
  email: string;
  username: string;
  password: string;
  specialization: string;
  status: "active" | "disabled";
  createdAt: string;
}

function ensureLocalJuriesFile(): JuryCredentialRecord[] {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(JURIES_FILE)) {
    fs.writeFileSync(JURIES_FILE, JSON.stringify([], null, 2), "utf-8");
    return [];
  }
  try {
    const raw = JSON.parse(fs.readFileSync(JURIES_FILE, "utf-8"));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

async function initJuriesTable() {
  if (!pool) return;
  return runOnceInitialized("jury_credentials_init", async () => {
    const client = await pool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS jury_credentials (
          id VARCHAR(64) PRIMARY KEY,
          event_slug VARCHAR(120) NOT NULL,
          name VARCHAR(150) NOT NULL,
          email VARCHAR(180) NOT NULL DEFAULT '',
          username VARCHAR(120) NOT NULL UNIQUE,
          password VARCHAR(160) NOT NULL,
          specialization VARCHAR(180) NOT NULL DEFAULT 'Technical & Innovation Panel',
          status VARCHAR(30) NOT NULL DEFAULT 'active',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);
    } finally {
      client.release();
    }
  });
}

export async function getJuryCredentials(): Promise<JuryCredentialRecord[]> {
  if (pool) {
    try {
      await initJuriesTable();
      const res = await pool.query(`SELECT * FROM jury_credentials ORDER BY created_at DESC`);
      return res.rows.map((r) => ({
        id: r.id,
        eventSlug: r.event_slug,
        name: r.name,
        email: r.email || "",
        username: r.username,
        password: r.password,
        specialization: r.specialization || "Evaluation Panel",
        status: r.status === "disabled" ? "disabled" : "active",
        createdAt: new Date(r.created_at).toISOString(),
      }));
    } catch (err) {
      console.warn("Postgres getJuryCredentials fallback:", err?.message || err);
    }
  }
  return ensureLocalJuriesFile();
}

export async function upsertJuryCredential(input: {
  id?: string;
  eventSlug: string;
  name: string;
  email?: string;
  username: string;
  password: string;
  specialization?: string;
  status?: "active" | "disabled";
}): Promise<JuryCredentialRecord[]> {
  const rec: JuryCredentialRecord = {
    id: input.id || `JRY-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
    eventSlug: input.eventSlug.trim(),
    name: input.name.trim(),
    email: (input.email || "").trim(),
    username: input.username.trim().toLowerCase(),
    password: input.password.trim(),
    specialization: (input.specialization || "Technical & Innovation Jury").trim(),
    status: input.status === "disabled" ? "disabled" : "active",
    createdAt: new Date().toISOString(),
  };

  if (pool) {
    try {
      await initJuriesTable();
      await pool.query(
        `INSERT INTO jury_credentials (id, event_slug, name, email, username, password, specialization, status, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         ON CONFLICT (username) DO UPDATE SET
           event_slug = EXCLUDED.event_slug,
           name = EXCLUDED.name,
           email = EXCLUDED.email,
           password = EXCLUDED.password,
           specialization = EXCLUDED.specialization,
           status = EXCLUDED.status`,
        [
          rec.id,
          rec.eventSlug,
          rec.name,
          rec.email,
          rec.username,
          rec.password,
          rec.specialization,
          rec.status,
          rec.createdAt,
        ]
      );
      return await getJuryCredentials();
    } catch (err) {
      console.error("Postgres upsertJuryCredential fallback:", err);
    }
  }

  const list = ensureLocalJuriesFile();
  const idx = list.findIndex((item) => item.id === rec.id || item.username === rec.username);
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...rec, id: list[idx].id };
  } else {
    list.unshift(rec);
  }
  fs.writeFileSync(JURIES_FILE, JSON.stringify(list, null, 2), "utf-8");
  return list;
}

export async function updateJuryStatus(id: string, status: "active" | "disabled"): Promise<JuryCredentialRecord[]> {
  if (pool) {
    try {
      await initJuriesTable();
      await pool.query(`UPDATE jury_credentials SET status = $1 WHERE id = $2`, [status, id]);
      return await getJuryCredentials();
    } catch (err) {
      console.error("Postgres updateJuryStatus fallback:", err);
    }
  }

  const list = ensureLocalJuriesFile();
  const item = list.find((j) => j.id === id);
  if (item) {
    item.status = status;
    fs.writeFileSync(JURIES_FILE, JSON.stringify(list, null, 2), "utf-8");
  }
  return list;
}

export async function deleteJuryCredential(id: string): Promise<JuryCredentialRecord[]> {
  if (pool) {
    try {
      await initJuriesTable();
      await pool.query(`DELETE FROM jury_credentials WHERE id = $1`, [id]);
      return await getJuryCredentials();
    } catch (err) {
      console.error("Postgres deleteJuryCredential fallback:", err);
    }
  }

  const list = ensureLocalJuriesFile().filter((j) => j.id !== id);
  fs.writeFileSync(JURIES_FILE, JSON.stringify(list, null, 2), "utf-8");
  return list;
}
