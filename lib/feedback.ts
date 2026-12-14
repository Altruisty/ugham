import fs from "fs";
import path from "path";
import { pgPool as pool, runOnceInitialized } from "./pgPool";

const DATA_DIR = path.join(process.cwd(), "data");
const FEEDBACK_FILE = path.join(DATA_DIR, "student_feedback.json");

export type FollowUpStatus = "Not Contacted" | "Contacted" | "Resolved";

export interface FeedbackQuestionnaireAnswers {
  q1_opinion?: string; // "Yes I like it" | "No"
  q1_reason?: string;
  q2_futureEvents?: string[];
  q2_other?: string;
  q3_exploreOpportunities?: string; // "Yes" | "No"
  q3_reason?: string;
  q4_recommend?: string; // "Definitely Yes" | "No"
  q4_reason?: string;
  q5_skillDevelopment?: string; // "Yes" | "No"
  q5_reason?: string;
  q6_expectations?: string;
  q7_appFeatures?: string;
  q8_ideas?: string;
}

export interface StudentFeedbackRecord {
  id: string;
  userName: string;
  userEmail: string;
  phone: string;
  collegeName: string;
  activityType: string; // Event | Programme | Course | Training
  eventSlug: string;
  eventName: string;
  rating: number;
  category: string;
  comment: string;
  answers?: FeedbackQuestionnaireAnswers;
  followUpStatus: FollowUpStatus;
  adminNotes?: string;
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
  return runOnceInitialized("student_feedback_init_v2", async () => {
    const client = await pool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS student_feedback (
          id VARCHAR(64) PRIMARY KEY,
          user_name VARCHAR(150) NOT NULL,
          user_email VARCHAR(180) NOT NULL,
          phone VARCHAR(40) NOT NULL DEFAULT '',
          college_name VARCHAR(255) NOT NULL DEFAULT '',
          activity_type VARCHAR(60) NOT NULL DEFAULT 'Event',
          event_slug VARCHAR(120) NOT NULL DEFAULT '',
          event_name VARCHAR(200) NOT NULL DEFAULT '',
          rating INT NOT NULL DEFAULT 5,
          category VARCHAR(120) NOT NULL DEFAULT 'Event Experience',
          comment TEXT NOT NULL DEFAULT '',
          answers JSONB DEFAULT '{}',
          follow_up_status VARCHAR(40) NOT NULL DEFAULT 'Not Contacted',
          admin_notes TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);
      await client.query(`
        ALTER TABLE student_feedback ADD COLUMN IF NOT EXISTS phone VARCHAR(40) NOT NULL DEFAULT '';
        ALTER TABLE student_feedback ADD COLUMN IF NOT EXISTS activity_type VARCHAR(60) NOT NULL DEFAULT 'Event';
        ALTER TABLE student_feedback ADD COLUMN IF NOT EXISTS answers JSONB DEFAULT '{}';
        ALTER TABLE student_feedback ADD COLUMN IF NOT EXISTS follow_up_status VARCHAR(40) NOT NULL DEFAULT 'Not Contacted';
        ALTER TABLE student_feedback ADD COLUMN IF NOT EXISTS admin_notes TEXT NOT NULL DEFAULT '';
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
        phone: r.phone || "",
        collegeName: r.college_name || "",
        activityType: r.activity_type || "Event",
        eventSlug: r.event_slug || "",
        eventName: r.event_name || "",
        rating: Number(r.rating || 5),
        category: r.category || "Event Experience",
        comment: r.comment || "",
        answers: typeof r.answers === "string" ? JSON.parse(r.answers) : r.answers || {},
        followUpStatus: (r.follow_up_status as FollowUpStatus) || "Not Contacted",
        adminNotes: r.admin_notes || "",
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
  phone?: string;
  collegeName?: string;
  activityType?: string;
  eventSlug: string;
  eventName: string;
  rating?: number;
  category?: string;
  comment?: string;
  answers?: FeedbackQuestionnaireAnswers;
}): Promise<StudentFeedbackRecord> {
  const answers = input.answers || {};
  const derivedComment =
    (input.comment || "").trim() ||
    answers.q6_expectations?.trim() ||
    answers.q8_ideas?.trim() ||
    answers.q1_opinion ||
    "Submitted 10-point questionnaire feedback";

  const record: StudentFeedbackRecord = {
    id: `FBK-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
    userName: input.userName.trim(),
    userEmail: input.userEmail.trim().toLowerCase(),
    phone: (input.phone || "").trim(),
    collegeName: (input.collegeName || "").trim(),
    activityType: (input.activityType || "Event").trim(),
    eventSlug: input.eventSlug.trim(),
    eventName: input.eventName.trim(),
    rating: Math.min(5, Math.max(1, Number(input.rating) || 5)),
    category: (input.category || "Event & Programme Feedback").trim(),
    comment: derivedComment,
    answers,
    followUpStatus: "Not Contacted",
    adminNotes: "",
    createdAt: new Date().toISOString(),
  };

  if (pool) {
    try {
      await initFeedbackTable();
      await pool.query(
        `INSERT INTO student_feedback (
          id, user_name, user_email, phone, college_name, activity_type, event_slug, event_name,
          rating, category, comment, answers, follow_up_status, admin_notes, created_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
        [
          record.id,
          record.userName,
          record.userEmail,
          record.phone,
          record.collegeName,
          record.activityType,
          record.eventSlug,
          record.eventName,
          record.rating,
          record.category,
          record.comment,
          JSON.stringify(record.answers || {}),
          record.followUpStatus,
          record.adminNotes || "",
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

export async function updateFeedbackFollowUp(
  id: string,
  followUpStatus: FollowUpStatus,
  adminNotes?: string
): Promise<StudentFeedbackRecord[]> {
  if (pool) {
    try {
      await initFeedbackTable();
      await pool.query(
        `UPDATE student_feedback
         SET follow_up_status = $1,
             admin_notes = COALESCE($2, admin_notes)
         WHERE id = $3`,
        [followUpStatus, adminNotes !== undefined ? adminNotes : null, id]
      );
    } catch (err) {
      console.error("Postgres updateFeedbackFollowUp fallback:", err);
    }
  }

  const list = ensureLocalFeedbackFile();
  const idx = list.findIndex((item) => item.id === id);
  if (idx >= 0) {
    list[idx] = {
      ...list[idx],
      followUpStatus,
      adminNotes: adminNotes !== undefined ? adminNotes : list[idx].adminNotes || "",
    };
    fs.writeFileSync(FEEDBACK_FILE, JSON.stringify(list, null, 2), "utf-8");
  }
  return getStudentFeedback();
}
