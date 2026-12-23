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

function getSeedFeedbackRecords(): StudentFeedbackRecord[] {
  const base = Date.now();
  return [
    {
      id: "fb_seed_01",
      userName: "Ananya Krishnan",
      userEmail: "ananya.k@srm.edu.in",
      phone: "9840123401",
      collegeName: "SRM Institute of Science and Technology",
      activityType: "Event",
      eventSlug: "hackpick",
      eventName: "HackPick Chennai Edition",
      rating: 5,
      category: "Event Experience",
      comment: "Loved the structured three-round format and problem statement clarity.",
      answers: {
        q1_opinion: "Yes I like it",
        q2_futureEvents: ["Hackathons", "Workshops", "Networking Events"],
        q3_exploreOpportunities: "Yes",
        q4_recommend: "Definitely Yes",
        q5_skillDevelopment: "Yes",
        q6_expectations: "More industry mentor office hours before the Grand Finale.",
        q7_appFeatures: "In-app team chat and real-time mentor slot booking.",
        q8_ideas: "Run domain-specific pre-hackathon bootcamps.",
      },
      followUpStatus: "Resolved",
      adminNotes: "Thanked student and shared bootcamp calendar.",
      createdAt: new Date(base - 1000 * 60 * 60 * 2).toISOString(),
    },
    {
      id: "fb_seed_02",
      userName: "Karthik Raja",
      userEmail: "karthik.r@psgtech.ac.in",
      phone: "9840123402",
      collegeName: "PSG College of Technology",
      activityType: "Event",
      eventSlug: "hackpick",
      eventName: "HackPick Chennai Edition",
      rating: 5,
      category: "Mentorship",
      comment: "Problem statements matched real industry needs very closely.",
      answers: {
        q1_opinion: "Yes I like it",
        q2_futureEvents: ["Hackathons", "Competitions"],
        q3_exploreOpportunities: "Yes",
        q4_recommend: "Definitely Yes",
        q5_skillDevelopment: "Yes",
        q6_expectations: "Clear rubric breakdown per round.",
        q7_appFeatures: "Live leaderboard updates after each round.",
        q8_ideas: "Partner with more hardware/IoT labs.",
      },
      followUpStatus: "Contacted",
      adminNotes: "Called and noted IoT lab suggestion.",
      createdAt: new Date(base - 1000 * 60 * 60 * 6).toISOString(),
    },
    {
      id: "fb_seed_03",
      userName: "Divya Bharathi",
      userEmail: "divya.b@annauniv.edu",
      phone: "9840123403",
      collegeName: "Anna University CEG",
      activityType: "Event",
      eventSlug: "shepitch_chennai",
      eventName: "ShePitch Chennai Edition 2",
      rating: 5,
      category: "Pitch Coaching",
      comment: "ShePitch gave our women-led startup team tremendous confidence.",
      answers: {
        q1_opinion: "Yes I like it",
        q2_futureEvents: ["Competitions", "Conferences", "Networking Events"],
        q3_exploreOpportunities: "Yes",
        q4_recommend: "Definitely Yes",
        q5_skillDevelopment: "Yes",
        q6_expectations: "Investor office hours post-finale.",
        q7_appFeatures: "Pitch deck feedback upload view.",
        q8_ideas: "Quarterly alumni founder meetups.",
      },
      followUpStatus: "Not Contacted",
      createdAt: new Date(base - 1000 * 60 * 60 * 12).toISOString(),
    },
    {
      id: "fb_seed_04",
      userName: "Vikram Menon",
      userEmail: "vikram.m@iitm.ac.in",
      phone: "9840123404",
      collegeName: "Indian Institute of Technology (IIT) Madras",
      activityType: "Event",
      eventSlug: "hackpick",
      eventName: "HackPick Chennai Edition",
      rating: 4,
      category: "Portal UX",
      comment: "Clean portal UI and fast registration flow.",
      answers: {
        q1_opinion: "Yes I like it",
        q2_futureEvents: ["Hackathons", "Seminars"],
        q3_exploreOpportunities: "Yes",
        q4_recommend: "Definitely Yes",
        q5_skillDevelopment: "Yes",
        q6_expectations: "Faster Round 1 result turnaround.",
        q7_appFeatures: "Dark mode toggle in student portal.",
        q8_ideas: "GitHub repository auto-preview in submissions.",
      },
      followUpStatus: "Not Contacted",
      createdAt: new Date(base - 1000 * 60 * 60 * 24).toISOString(),
    },
    {
      id: "fb_seed_05",
      userName: "Priyadharshini S.",
      userEmail: "priya.s@vit.ac.in",
      phone: "9840123405",
      collegeName: "Vellore Institute of Technology (VIT)",
      activityType: "Event",
      eventSlug: "shepitch_coimbatore",
      eventName: "ShePitch Coimbatore Edition",
      rating: 5,
      category: "Event Experience",
      comment: "Super inspiring event with welcoming judges and volunteers.",
      answers: {
        q1_opinion: "Yes I like it",
        q2_futureEvents: ["Workshops", "Webinars", "Competitions"],
        q3_exploreOpportunities: "Yes",
        q4_recommend: "Definitely Yes",
        q5_skillDevelopment: "Yes",
        q6_expectations: "More regional editions across Tamil Nadu.",
        q7_appFeatures: "Downloadable invoice receipt directly in My Activities.",
        q8_ideas: "Add a peer feedback wall for finalists.",
      },
      followUpStatus: "Contacted",
      createdAt: new Date(base - 1000 * 60 * 60 * 32).toISOString(),
    },
    {
      id: "fb_seed_06",
      userName: "Arjun Verma",
      userEmail: "arjun.v@nitt.edu",
      phone: "9840123406",
      collegeName: "National Institute of Technology (NIT) Trichy",
      activityType: "Event",
      eventSlug: "hackpick",
      eventName: "HackPick Chennai Edition",
      rating: 4,
      category: "Logistics",
      comment: "Well organized rounds; would love clearer venue directions earlier.",
      answers: {
        q1_opinion: "Yes I like it",
        q2_futureEvents: ["Hackathons", "Conferences"],
        q3_exploreOpportunities: "Yes",
        q4_recommend: "Definitely Yes",
        q5_skillDevelopment: "Yes",
        q6_expectations: "Publish exact venue map 2 weeks in advance.",
        q7_appFeatures: "Embedded venue map on the Check-In pass.",
        q8_ideas: "Provide travel stipend info for outstation finalists.",
      },
      followUpStatus: "Not Contacted",
      createdAt: new Date(base - 1000 * 60 * 60 * 44).toISOString(),
    },
    {
      id: "fb_seed_07",
      userName: "Meenakshi Nair",
      userEmail: "meenakshi.n@amrita.edu",
      phone: "9840123407",
      collegeName: "Amrita Vishwa Vidyapeetham",
      activityType: "Programme",
      eventSlug: "shepitch_coimbatore",
      eventName: "ShePitch Coimbatore Edition",
      rating: 5,
      category: "Mentorship",
      comment: "The pitching guide deck helped us structure our financials cleanly.",
      answers: {
        q1_opinion: "Yes I like it",
        q2_futureEvents: ["Workshops", "Seminars", "Networking Events"],
        q3_exploreOpportunities: "Yes",
        q4_recommend: "Definitely Yes",
        q5_skillDevelopment: "Yes",
        q6_expectations: "Follow-up startup incubation guidance.",
        q7_appFeatures: "Calendar sync (.ics export).",
        q8_ideas: "Recorded masterclasses library.",
      },
      followUpStatus: "Resolved",
      createdAt: new Date(base - 1000 * 60 * 60 * 52).toISOString(),
    },
    {
      id: "fb_seed_08",
      userName: "Sanjay Kumar",
      userEmail: "sanjay.k@ssn.edu.in",
      phone: "9840123408",
      collegeName: "SSN College of Engineering",
      activityType: "Event",
      eventSlug: "hackpick",
      eventName: "HackPick Chennai Edition",
      rating: 3,
      category: "Support",
      comment: "Good competition overall, needed quicker ticket replies during Round 1.",
      answers: {
        q1_opinion: "No",
        q1_reason: "Support desk response took over 24 hours on submission day.",
        q2_futureEvents: ["Hackathons", "Webinars"],
        q3_exploreOpportunities: "Yes",
        q4_recommend: "No",
        q4_reason: "Faster live support during submission deadlines.",
        q5_skillDevelopment: "Yes",
        q6_expectations: "Instant WhatsApp helpdesk alerts during peak hours.",
        q7_appFeatures: "Live ticket SLA badge.",
        q8_ideas: "Extend buffer window by 2 hours on server issues.",
      },
      followUpStatus: "Not Contacted",
      createdAt: new Date(base - 1000 * 60 * 60 * 60).toISOString(),
    },
    {
      id: "fb_seed_09",
      userName: "Nivetha Raman",
      userEmail: "nivetha.r@cit.edu.in",
      phone: "9840123409",
      collegeName: "Coimbatore Institute of Technology",
      activityType: "Course",
      eventSlug: "shepitch_coimbatore",
      eventName: "ShePitch Coimbatore Edition",
      rating: 5,
      category: "Event Experience",
      comment: "Loved how accessible and transparent the judging process felt.",
      answers: {
        q1_opinion: "Yes I like it",
        q2_futureEvents: ["Workshops", "Competitions", "Networking Events"],
        q3_exploreOpportunities: "Yes",
        q4_recommend: "Definitely Yes",
        q5_skillDevelopment: "Yes",
        q6_expectations: "More internship tracks linked to pitches.",
        q7_appFeatures: "One-click LinkedIn certificate share.",
        q8_ideas: "Add product teardown sessions.",
      },
      followUpStatus: "Contacted",
      createdAt: new Date(base - 1000 * 60 * 60 * 72).toISOString(),
    },
    {
      id: "fb_seed_10",
      userName: "Rohan Dev",
      userEmail: "rohan.d@sastra.edu",
      phone: "9840123410",
      collegeName: "SASTRA Deemed University",
      activityType: "Training",
      eventSlug: "hackpick",
      eventName: "HackPick Chennai Edition",
      rating: 4,
      category: "Internship Track",
      comment: "Excited for the internship shortlist and offline demo day.",
      answers: {
        q1_opinion: "Yes I like it",
        q2_futureEvents: ["Hackathons", "Workshops", "Conferences"],
        q3_exploreOpportunities: "Yes",
        q4_recommend: "Definitely Yes",
        q5_skillDevelopment: "Yes",
        q6_expectations: "Direct feedback from hiring partners.",
        q7_appFeatures: "Skill badge verification page.",
        q8_ideas: "Host mock jury sessions online before Grand Finale.",
      },
      followUpStatus: "Not Contacted",
      createdAt: new Date(base - 1000 * 60 * 60 * 84).toISOString(),
    },
  ];
}

const IS_PROD = process.env.NODE_ENV === "production";
const DEV_SEEDS_ENABLED = !IS_PROD && process.env.ENABLE_DEV_SEEDS === "true";

function ensureLocalFeedbackFile(): StudentFeedbackRecord[] {
  if (IS_PROD) return [];
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(FEEDBACK_FILE)) {
    if (!DEV_SEEDS_ENABLED) return [];
    const seeded = getSeedFeedbackRecords();
    fs.writeFileSync(FEEDBACK_FILE, JSON.stringify(seeded, null, 2), "utf-8");
    return seeded;
  }
  try {
    const raw = JSON.parse(fs.readFileSync(FEEDBACK_FILE, "utf-8"));
    if (Array.isArray(raw) && raw.length > 0) return raw;
    if (!DEV_SEEDS_ENABLED) return [];
    const seeded = getSeedFeedbackRecords();
    fs.writeFileSync(FEEDBACK_FILE, JSON.stringify(seeded, null, 2), "utf-8");
    return seeded;
  } catch {
    return DEV_SEEDS_ENABLED ? getSeedFeedbackRecords() : [];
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

  if (!IS_PROD) {
    const list = ensureLocalFeedbackFile();
    list.unshift(record);
    try {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(FEEDBACK_FILE, JSON.stringify(list, null, 2), "utf-8");
    } catch {}
  }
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
      console.error("Postgres updateFeedbackFollowUp error:", err);
      if (IS_PROD) throw err;
    }
  }

  if (!IS_PROD) {
    const list = ensureLocalFeedbackFile();
    const idx = list.findIndex((item) => item.id === id);
    if (idx >= 0) {
      list[idx] = {
        ...list[idx],
        followUpStatus,
        adminNotes: adminNotes !== undefined ? adminNotes : list[idx].adminNotes || "",
      };
      try {
        if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
        fs.writeFileSync(FEEDBACK_FILE, JSON.stringify(list, null, 2), "utf-8");
      } catch {}
    }
  }
  return getStudentFeedback();
}
