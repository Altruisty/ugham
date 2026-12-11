import fs from "fs";
import path from "path";
import { pgPool as pool, runOnceInitialized } from "./pgPool";

const DATA_DIR = path.join(process.cwd(), "data");
const FEEDBACK_FILE = path.join(DATA_DIR, "student_feedback.json");

export interface StudentFeedbackRecord {
  id: string;
  userName: string;
  userEmail: string;
  collegeName: string;
  eventSlug: string;
  eventName: string;
  rating: number;
  category: string;
  comment: string;
  createdAt: string;
}

function ensureLocalFeedbackFile(): StudentFeedbackRecord[] {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(FEEDBACK_FILE)) {
    fs.writeFileSync(FEEDBACK_FILE, JSON.stringify([], null, 2), "utf-8");
    return [];
  }
  try {
    const raw = JSON.parse(fs.readFileSync(FEEDBACK_FILE, "utf-8"));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

async function initFeedbackTable() {
  if (!pool) return;
  return runOnceInitialized("student_feedback_init", async () => {
    const client = await pool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS student_feedback (
          id VARCHAR(64) PRIMARY KEY,
          user_name VARCHAR(150) NOT NULL,
          user_email VARCHAR(180) NOT NULL,
          college_name VARCHAR(255) NOT NULL DEFAULT '',
          event_slug VARCHAR(120) NOT NULL DEFAULT '',
          event_name VARCHAR(200) NOT NULL DEFAULT '',
          rating INT NOT NULL DEFAULT 5,
          category VARCHAR(120) NOT NULL DEFAULT 'Event Experience',
          comment TEXT NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);
    } finally {
      client.release();
    }
  });
}

export async function getStudentFeedback(): Promise<StudentFeedbackRecord[]> {
  if (pool) {
    try {
      await initFeedbackTable();
      const res = await pool.query(`SELECT * FROM student_feedback ORDER BY created_at DESC`);
      return res.rows.map((r) => ({
        id: r.id,
        userName: r.user_name,
        userEmail: r.user_email,
        collegeName: r.college_name || "",
        eventSlug: r.event_slug || "",
        eventName: r.event_name || "",
        rating: Number(r.rating || 5),
        category: r.category || "Event Experience",
        comment: r.comment || "",
        createdAt: new Date(r.created_at).toISOString(),
      }));
    } catch (err) {
      console.error("Postgres getStudentFeedback fallback:", err);
    }
  }
  return ensureLocalFeedbackFile();
}

export async function createStudentFeedback(input: {
  userName: string;
  userEmail: string;
  collegeName?: string;
  eventSlug: string;
  eventName: string;
  rating: number;
  category?: string;
  comment: string;
}): Promise<StudentFeedbackRecord> {
  const record: StudentFeedbackRecord = {
    id: `FBK-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
    userName: input.userName.trim(),
    userEmail: input.userEmail.trim().toLowerCase(),
    collegeName: (input.collegeName || "").trim(),
    eventSlug: input.eventSlug.trim(),
    eventName: input.eventName.trim(),
    rating: Math.min(5, Math.max(1, Number(input.rating) || 5)),
    category: (input.category || "Event Experience").trim(),
    comment: input.comment.trim(),
    createdAt: new Date().toISOString(),
  };

  if (pool) {
    try {
      await initFeedbackTable();
      await pool.query(
        `INSERT INTO student_feedback (
          id, user_name, user_email, college_name, event_slug, event_name, rating, category, comment, created_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          record.id,
          record.userName,
          record.userEmail,
          record.collegeName,
          record.eventSlug,
          record.eventName,
          record.rating,
          record.category,
          record.comment,
          record.createdAt,
        ]
      );
      return record;
    } catch (err) {
      console.error("Postgres createStudentFeedback fallback:", err);
    }
  }

  const list = ensureLocalFeedbackFile();
  list.unshift(record);
  fs.writeFileSync(FEEDBACK_FILE, JSON.stringify(list, null, 2), "utf-8");
  return record;
}
