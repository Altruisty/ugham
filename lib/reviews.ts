import fs from "fs";
import path from "path";
import { pgPool as pool, runOnceInitialized } from "./pgPool";

const DATA_DIR = path.join(process.cwd(), "data");
const REVIEWS_FILE = path.join(DATA_DIR, "student_reviews.json");

export interface StudentReviewRecord {
  id: string;
  userName: string;
  userEmail: string;
  phone: string;
  collegeName: string;
  eventSlug: string;
  eventName: string;
  rating: number; // 1 to 5
  headline: string;
  comment: string;
  createdAt: string;
}

export interface ReviewsSummary {
  totalReviews: number;
  averageRating: number;
  distribution: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
}

function ensureLocalReviewsFile(): StudentReviewRecord[] {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(REVIEWS_FILE)) {
    fs.writeFileSync(REVIEWS_FILE, JSON.stringify([], null, 2), "utf-8");
    return [];
  }
  try {
    const raw = JSON.parse(fs.readFileSync(REVIEWS_FILE, "utf-8"));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

async function initReviewsTable() {
  if (!pool) return;
  return runOnceInitialized("student_reviews_init_v1", async () => {
    const client = await pool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS student_reviews (
          id VARCHAR(64) PRIMARY KEY,
          user_name VARCHAR(150) NOT NULL,
          user_email VARCHAR(180) NOT NULL,
          phone VARCHAR(40) NOT NULL DEFAULT '',
          college_name VARCHAR(255) NOT NULL DEFAULT '',
          event_slug VARCHAR(120) NOT NULL DEFAULT '',
          event_name VARCHAR(200) NOT NULL DEFAULT '',
          rating INT NOT NULL DEFAULT 5,
          headline VARCHAR(255) NOT NULL DEFAULT '',
          comment TEXT NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);
    } finally {
      client.release();
    }
  });
}

export async function getStudentReviews(): Promise<StudentReviewRecord[]> {
  if (pool) {
    try {
      await initReviewsTable();
      const res = await pool.query(`SELECT * FROM student_reviews ORDER BY created_at DESC`);
      return res.rows.map((r) => ({
        id: r.id,
        userName: r.user_name,
        userEmail: r.user_email,
        phone: r.phone || "",
        collegeName: r.college_name || "",
        eventSlug: r.event_slug || "",
        eventName: r.event_name || "",
        rating: Math.min(5, Math.max(1, Number(r.rating || 5))),
        headline: r.headline || "",
        comment: r.comment || "",
        createdAt: new Date(r.created_at).toISOString(),
      }));
    } catch (err) {
      console.error("Postgres getStudentReviews fallback:", err);
    }
  }
  return ensureLocalReviewsFile();
}

export function computeReviewsSummary(reviews: StudentReviewRecord[]): ReviewsSummary {
  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  if (reviews.length === 0) {
    return { totalReviews: 0, averageRating: 0, distribution };
  }
  let sum = 0;
  for (const r of reviews) {
    const star = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 5))) as 1 | 2 | 3 | 4 | 5;
    distribution[star] += 1;
    sum += star;
  }
  return {
    totalReviews: reviews.length,
    averageRating: Number((sum / reviews.length).toFixed(1)),
    distribution,
  };
}

export async function createStudentReview(input: {
  userName: string;
  userEmail: string;
  phone?: string;
  collegeName?: string;
  eventSlug?: string;
  eventName?: string;
  rating: number;
  headline?: string;
  comment: string;
}): Promise<StudentReviewRecord> {
  const record: StudentReviewRecord = {
    id: `REV-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
    userName: input.userName.trim(),
    userEmail: input.userEmail.trim().toLowerCase(),
    phone: (input.phone || "").trim(),
    collegeName: (input.collegeName || "").trim(),
    eventSlug: (input.eventSlug || "general").trim(),
    eventName: (input.eventName || input.eventSlug || "UGHAM Community").trim(),
    rating: Math.min(5, Math.max(1, Math.round(Number(input.rating) || 5))),
    headline: (input.headline || "").trim(),
    comment: input.comment.trim(),
    createdAt: new Date().toISOString(),
  };

  if (pool) {
    try {
      await initReviewsTable();
      await pool.query(
        `INSERT INTO student_reviews (
          id, user_name, user_email, phone, college_name, event_slug, event_name, rating, headline, comment, created_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [
          record.id,
          record.userName,
          record.userEmail,
          record.phone,
          record.collegeName,
          record.eventSlug,
          record.eventName,
          record.rating,
          record.headline,
          record.comment,
          record.createdAt,
        ]
      );
      return record;
    } catch (err) {
      console.error("Postgres createStudentReview fallback:", err);
    }
  }

  const list = ensureLocalReviewsFile();
  list.unshift(record);
  fs.writeFileSync(REVIEWS_FILE, JSON.stringify(list, null, 2), "utf-8");
  return record;
}
