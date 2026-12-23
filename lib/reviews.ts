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

function getSeedReviewsRecords(): StudentReviewRecord[] {
  const base = Date.now();
  return [
    {
      id: "rev_seed_01",
      userName: "Ananya Krishnan",
      userEmail: "ananya.k@srm.edu.in",
      phone: "9840123401",
      collegeName: "SRM Institute of Science and Technology",
      eventSlug: "hackpick",
      eventName: "HackPick Chennai Edition",
      rating: 5,
      headline: "Best industry-focused student hackathon!",
      comment: "Every problem statement felt realistic and relevant. The submission portal and QR check-in flow worked smoothly.",
      createdAt: new Date(base - 1000 * 60 * 60 * 3).toISOString(),
    },
    {
      id: "rev_seed_02",
      userName: "Divya Bharathi",
      userEmail: "divya.b@annauniv.edu",
      phone: "9840123403",
      collegeName: "Anna University CEG",
      eventSlug: "shepitch_chennai",
      eventName: "ShePitch Chennai Edition 2",
      rating: 5,
      headline: "Empowering stage for women innovators",
      comment: "The judges gave sharp, constructive business feedback. Walking away with real connections and mentor support.",
      createdAt: new Date(base - 1000 * 60 * 60 * 9).toISOString(),
    },
    {
      id: "rev_seed_03",
      userName: "Karthik Raja",
      userEmail: "karthik.r@psgtech.ac.in",
      phone: "9840123402",
      collegeName: "PSG College of Technology",
      eventSlug: "hackpick",
      eventName: "HackPick Chennai Edition",
      rating: 5,
      headline: "Transparent round updates and fast UI",
      comment: "Loved how easy it was to invite teammates, check timelines, and track Round 1 through Grand Finale.",
      createdAt: new Date(base - 1000 * 60 * 60 * 15).toISOString(),
    },
    {
      id: "rev_seed_04",
      userName: "Priyadharshini S.",
      userEmail: "priya.s@vit.ac.in",
      phone: "9840123405",
      collegeName: "Vellore Institute of Technology (VIT)",
      eventSlug: "shepitch_coimbatore",
      eventName: "ShePitch Coimbatore Edition",
      rating: 4,
      headline: "Great energy and supportive volunteers",
      comment: "Coimbatore edition was super well coordinated. Would love even more time for Q&A with investors.",
      createdAt: new Date(base - 1000 * 60 * 60 * 26).toISOString(),
    },
    {
      id: "rev_seed_05",
      userName: "Vikram Menon",
      userEmail: "vikram.m@iitm.ac.in",
      phone: "9840123404",
      collegeName: "Indian Institute of Technology (IIT) Madras",
      eventSlug: "hackpick",
      eventName: "HackPick Chennai Edition",
      rating: 5,
      headline: "Strong technical jury panel",
      comment: "The Q&A focused genuinely on architecture feasibility and real-world deployment rather than just slides.",
      createdAt: new Date(base - 1000 * 60 * 60 * 35).toISOString(),
    },
    {
      id: "rev_seed_06",
      userName: "Arjun Verma",
      userEmail: "arjun.v@nitt.edu",
      phone: "9840123406",
      collegeName: "National Institute of Technology (NIT) Trichy",
      eventSlug: "hackpick",
      eventName: "HackPick Chennai Edition",
      rating: 4,
      headline: "Awesome networking & internship tracks",
      comment: "High-quality teams competing from top colleges. The project internship promise is a huge motivator.",
      createdAt: new Date(base - 1000 * 60 * 60 * 48).toISOString(),
    },
    {
      id: "rev_seed_07",
      userName: "Meenakshi Nair",
      userEmail: "meenakshi.n@amrita.edu",
      phone: "9840123407",
      collegeName: "Amrita Vishwa Vidyapeetham",
      eventSlug: "shepitch_coimbatore",
      eventName: "ShePitch Coimbatore Edition",
      rating: 5,
      headline: "Smooth experience from signup to finale",
      comment: "Instant confirmation email, clear sample PPTs, and timely WhatsApp announcements kept us aligned.",
      createdAt: new Date(base - 1000 * 60 * 60 * 56).toISOString(),
    },
    {
      id: "rev_seed_08",
      userName: "Sanjay Kumar",
      userEmail: "sanjay.k@ssn.edu.in",
      phone: "9840123408",
      collegeName: "SSN College of Engineering",
      eventSlug: "hackpick",
      eventName: "HackPick Chennai Edition",
      rating: 3,
      headline: "Great hackathon, support can be faster",
      comment: "Enjoyed building our prototype and presenting. Faster helpdesk responses on deadline day would make it 5/5.",
      createdAt: new Date(base - 1000 * 60 * 60 * 68).toISOString(),
    },
    {
      id: "rev_seed_09",
      userName: "Nivetha Raman",
      userEmail: "nivetha.r@cit.edu.in",
      phone: "9840123409",
      collegeName: "Coimbatore Institute of Technology",
      eventSlug: "shepitch_coimbatore",
      eventName: "ShePitch Coimbatore Edition",
      rating: 4,
      headline: "Super polished student platform",
      comment: "Really appreciate the modern certificate vault, timeline countdowns, and profile highlights section.",
      createdAt: new Date(base - 1000 * 60 * 60 * 78).toISOString(),
    },
    {
      id: "rev_seed_10",
      userName: "Rohan Dev",
      userEmail: "rohan.d@sastra.edu",
      phone: "9840123410",
      collegeName: "SASTRA Deemed University",
      eventSlug: "hackpick",
      eventName: "HackPick Chennai Edition",
      rating: 5,
      headline: "Must-attend event for builders!",
      comment: "Our whole team learned a ton turning a problem statement into a working prototype in weeks.",
      createdAt: new Date(base - 1000 * 60 * 60 * 90).toISOString(),
    },
  ];
}

const IS_PROD = process.env.NODE_ENV === "production";
const DEV_SEEDS_ENABLED = !IS_PROD && process.env.ENABLE_DEV_SEEDS === "true";

function ensureLocalReviewsFile(): StudentReviewRecord[] {
  if (IS_PROD) return [];
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(REVIEWS_FILE)) {
    if (!DEV_SEEDS_ENABLED) return [];
    const seeded = getSeedReviewsRecords();
    fs.writeFileSync(REVIEWS_FILE, JSON.stringify(seeded, null, 2), "utf-8");
    return seeded;
  }
  try {
    const raw = JSON.parse(fs.readFileSync(REVIEWS_FILE, "utf-8"));
    if (Array.isArray(raw) && raw.length > 0) return raw;
    if (!DEV_SEEDS_ENABLED) return [];
    const seeded = getSeedReviewsRecords();
    fs.writeFileSync(REVIEWS_FILE, JSON.stringify(seeded, null, 2), "utf-8");
    return seeded;
  } catch {
    return DEV_SEEDS_ENABLED ? getSeedReviewsRecords() : [];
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

  if (!IS_PROD) {
    const list = ensureLocalReviewsFile();
    list.unshift(record);
    try {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(REVIEWS_FILE, JSON.stringify(list, null, 2), "utf-8");
    } catch {}
  }
  return record;
}
