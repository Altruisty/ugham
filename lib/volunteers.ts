import fs from "fs";
import path from "path";
import { pgPool as pool, runOnceInitialized } from "./pgPool";
import { hashPassword, verifyPassword, isScryptHash } from "./password";

const DATA_DIR = path.join(process.cwd(), "data");
const VOLUNTEERS_FILE = path.join(DATA_DIR, "volunteer_credentials.json");
const IS_PROD = process.env.NODE_ENV === "production";

export interface VolunteerCredentialRecord {
  id: string;
  eventSlug: string;
  name: string;
  email: string;
  username: string;
  password: string;
  roleLabel: string;
  status: "active" | "disabled";
  createdAt: string;
}

function readLocalVolunteersFile(): VolunteerCredentialRecord[] {
  if (IS_PROD) return [];
  try {
    if (!fs.existsSync(VOLUNTEERS_FILE)) return [];
    const raw = JSON.parse(fs.readFileSync(VOLUNTEERS_FILE, "utf-8"));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function writeLocalVolunteersFile(list: VolunteerCredentialRecord[]): void {
  if (IS_PROD) return;
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(VOLUNTEERS_FILE, JSON.stringify(list, null, 2), "utf-8");
  } catch {}
}

async function initVolunteersTable() {
  if (!pool) return;
  return runOnceInitialized("volunteer_credentials_init", async () => {
    const client = await pool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS volunteer_credentials (
          id VARCHAR(64) PRIMARY KEY,
          event_slug VARCHAR(120) NOT NULL,
          name VARCHAR(150) NOT NULL,
          email VARCHAR(180) NOT NULL DEFAULT '',
          username VARCHAR(120) NOT NULL UNIQUE,
          password TEXT NOT NULL,
          role_label VARCHAR(120) NOT NULL DEFAULT 'Registration & Check-In Desk',
          status VARCHAR(30) NOT NULL DEFAULT 'active',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);
      await client.query(`ALTER TABLE volunteer_credentials ALTER COLUMN password TYPE TEXT;`);
    } finally {
      client.release();
    }
  });
}

export async function getVolunteerCredentials(): Promise<VolunteerCredentialRecord[]> {
  if (pool) {
    try {
      await initVolunteersTable();
      const res = await pool.query(`SELECT * FROM volunteer_credentials ORDER BY created_at DESC`);
      return res.rows.map((r) => ({
        id: r.id,
        eventSlug: r.event_slug,
        name: r.name,
        email: r.email || "",
        username: r.username,
        password: r.password,
        roleLabel: r.role_label || "Check-In Desk",
        status: r.status === "disabled" ? "disabled" : "active",
        createdAt: new Date(r.created_at).toISOString(),
      }));
    } catch (err) {
      console.error("Postgres getVolunteerCredentials error:", err);
      if (IS_PROD) throw err;
    }
  }
  return readLocalVolunteersFile();
}

export async function upsertVolunteerCredential(input: {
  id?: string;
  eventSlug: string;
  name: string;
  email?: string;
  username: string;
  password: string;
  roleLabel?: string;
  status?: "active" | "disabled";
}): Promise<VolunteerCredentialRecord[]> {
  const rawPass = input.password.trim();
  const storedPassword = isScryptHash(rawPass) ? rawPass : hashPassword(rawPass);

  const rec: VolunteerCredentialRecord = {
    id: input.id || `VOL-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
    eventSlug: input.eventSlug.trim(),
    name: input.name.trim(),
    email: (input.email || "").trim(),
    username: input.username.trim().toLowerCase(),
    password: storedPassword,
    roleLabel: (input.roleLabel || "Registration & Check-In Desk").trim(),
    status: input.status === "disabled" ? "disabled" : "active",
    createdAt: new Date().toISOString(),
  };

  if (pool) {
    try {
      await initVolunteersTable();
      await pool.query(
        `INSERT INTO volunteer_credentials (id, event_slug, name, email, username, password, role_label, status, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         ON CONFLICT (username) DO UPDATE SET
           event_slug = EXCLUDED.event_slug,
           name = EXCLUDED.name,
           email = EXCLUDED.email,
           password = EXCLUDED.password,
           role_label = EXCLUDED.role_label,
           status = EXCLUDED.status`,
        [rec.id, rec.eventSlug, rec.name, rec.email, rec.username, rec.password, rec.roleLabel, rec.status, rec.createdAt]
      );
      return await getVolunteerCredentials();
    } catch (err) {
      console.error("Postgres upsertVolunteerCredential error:", err);
      if (IS_PROD) throw err;
    }
  }

  const list = readLocalVolunteersFile();
  const idx = list.findIndex((v) => v.id === rec.id || v.username === rec.username);
  if (idx >= 0) list[idx] = { ...list[idx], ...rec, id: list[idx].id };
  else list.unshift(rec);
  writeLocalVolunteersFile(list);
  return list;
}

export async function toggleVolunteerStatus(id: string, status: "active" | "disabled"): Promise<VolunteerCredentialRecord[]> {
  if (pool) {
    try {
      await initVolunteersTable();
      await pool.query(`UPDATE volunteer_credentials SET status=$1 WHERE id=$2`, [status, id]);
      return await getVolunteerCredentials();
    } catch (err) {
      console.error("Postgres toggleVolunteerStatus error:", err);
      if (IS_PROD) throw err;
    }
  }
  const list = readLocalVolunteersFile();
  const idx = list.findIndex((v) => v.id === id);
  if (idx >= 0) {
    list[idx].status = status;
    writeLocalVolunteersFile(list);
  }
  return list;
}

export async function deleteVolunteerCredential(id: string): Promise<VolunteerCredentialRecord[]> {
  if (pool) {
    try {
      await initVolunteersTable();
      await pool.query(`DELETE FROM volunteer_credentials WHERE id=$1`, [id]);
      return await getVolunteerCredentials();
    } catch (err) {
      console.error("Postgres deleteVolunteerCredential error:", err);
      if (IS_PROD) throw err;
    }
  }
  const list = readLocalVolunteersFile().filter((v) => v.id !== id);
  writeLocalVolunteersFile(list);
  return list;
}

export async function authenticateVolunteer(username: string, password: string): Promise<VolunteerCredentialRecord | null> {
  const cleanUser = username.trim().toLowerCase();
  const cleanPass = password.trim();
  const list = await getVolunteerCredentials();
  const matched = list.find((v) => v.username.toLowerCase() === cleanUser);
  if (!matched || matched.status !== "active") return null;

  const check = verifyPassword(cleanPass, matched.password);
  if (!check.valid) return null;

  if (check.needsRehash) {
    try {
      await upsertVolunteerCredential({
        id: matched.id,
        eventSlug: matched.eventSlug,
        name: matched.name,
        email: matched.email,
        username: matched.username,
        password: cleanPass,
        roleLabel: matched.roleLabel,
        status: matched.status,
      });
    } catch {}
  }

  return matched;
}
