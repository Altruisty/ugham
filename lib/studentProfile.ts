import fs from "fs";
import path from "path";
import { pgPool as pool, runOnceInitialized } from "./pgPool";

const DATA_DIR = path.join(process.cwd(), "data");
const PROFILES_FILE = path.join(DATA_DIR, "student_profiles.json");

export interface ProfileProjectItem {
  id: string;
  title: string;
  role: string;
  link?: string;
  description: string;
}

export interface ProfileHighlightItem {
  id: string;
  title: string;
  subtitle: string;
  date?: string;
  badge?: string;
  description?: string;
  link?: string;
}

export interface ProfileCertificateItem {
  id: string;
  title: string;
  issuer: string;
  issueDate?: string;
  credentialId?: string;
  credentialUrl?: string;
  fileDataUrl?: string;
  fileName?: string;
  notes?: string;
}

export interface ProfileWorkCalendarItem {
  id: string;
  date: string;
  title: string;
  type: "Event" | "Project Work" | "Submission" | "Session";
  notes?: string;
}

export interface StudentProfileData {
  email: string;
  name: string;
  headline: string;
  location: string;
  college: string;
  department: string;
  yearOfStudy: string;
  preferredDomain: string;
  bio: string;
  avatarUrl: string;
  skills: string[];
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl: string;
  otherUrl?: string;
  resumeName: string;
  resumeDataUrl: string;
  projects: ProfileProjectItem[];
  highlights?: ProfileHighlightItem[];
  certificates?: ProfileCertificateItem[];
  workCalendar?: ProfileWorkCalendarItem[];
  updatedAt: string;
}

function ensureLocalProfilesFile(): Record<string, StudentProfileData> {
  if (process.env.NODE_ENV === "production") return {};
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(PROFILES_FILE)) {
    fs.writeFileSync(PROFILES_FILE, JSON.stringify({}, null, 2), "utf-8");
  }
  try {
    return JSON.parse(fs.readFileSync(PROFILES_FILE, "utf-8") || "{}");
  } catch {
    return {};
  }
}

async function initProfilesDb() {
  if (!pool) return;
  return runOnceInitialized("student_profiles_init", async () => {
    const client = await pool!.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS student_profiles (
          email VARCHAR(180) PRIMARY KEY,
          profile_data JSONB NOT NULL DEFAULT '{}',
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);
    } finally {
      client.release();
    }
  });
}

export async function getStudentProfile(email: string): Promise<StudentProfileData | null> {
  const key = email.trim().toLowerCase();
  if (!key) return null;

  if (pool) {
    try {
      await initProfilesDb();
      const res = await pool.query(`SELECT profile_data FROM student_profiles WHERE email = $1`, [key]);
      if (res.rows.length > 0 && res.rows[0].profile_data) {
        const raw = res.rows[0].profile_data;
        return typeof raw === "string" ? JSON.parse(raw) : raw;
      }
    } catch (err) {
      console.error("Postgres getStudentProfile fallback:", err);
    }
  }

  const map = ensureLocalProfilesFile();
  return map[key] || null;
}

export async function getStudentProfilesByEmails(
  emails: string[]
): Promise<Record<string, StudentProfileData>> {
  const keys = Array.from(new Set(emails.map((e) => e.trim().toLowerCase()).filter(Boolean)));
  const out: Record<string, StudentProfileData> = {};
  if (keys.length === 0) return out;

  if (pool) {
    try {
      await initProfilesDb();
      const res = await pool.query(
        `SELECT email, profile_data FROM student_profiles WHERE email = ANY($1::text[])`,
        [keys]
      );
      for (const row of res.rows) {
        const raw = row.profile_data;
        if (raw) {
          out[row.email] = typeof raw === "string" ? JSON.parse(raw) : raw;
        }
      }
      return out;
    } catch (err) {
      console.error("Postgres getStudentProfilesByEmails fallback:", err);
    }
  }

  const map = ensureLocalProfilesFile();
  for (const k of keys) {
    if (map[k]) out[k] = map[k];
  }
  return out;
}

export async function saveStudentProfile(data: StudentProfileData): Promise<StudentProfileData> {
  const key = data.email.trim().toLowerCase();
  const normalized: StudentProfileData = {
    ...data,
    email: key,
    updatedAt: new Date().toISOString(),
  };

  if (pool) {
    try {
      await initProfilesDb();
      await pool.query(
        `INSERT INTO student_profiles (email, profile_data, updated_at)
         VALUES ($1, $2, $3)
         ON CONFLICT (email) DO UPDATE SET
           profile_data = EXCLUDED.profile_data,
           updated_at = EXCLUDED.updated_at`,
        [key, JSON.stringify(normalized), normalized.updatedAt]
      );
    } catch (err) {
      console.error("Postgres saveStudentProfile fallback:", err);
    }
  }

  if (process.env.NODE_ENV !== "production") {
    const map = ensureLocalProfilesFile();
    map[key] = normalized;
    try {
      fs.writeFileSync(PROFILES_FILE, JSON.stringify(map, null, 2), "utf-8");
    } catch {}
  }
  return normalized;
}
