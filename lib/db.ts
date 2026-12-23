import fs from "fs";
import path from "path";
import { pgPool as pool, runOnceInitialized } from "./pgPool";

const IS_PROD = process.env.NODE_ENV === "production";

function safeWriteLocalFile(filePath: string, data: string): void {
  if (IS_PROD) return;
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(filePath, data, "utf-8");
  } catch {}
}

// Local fallback file path when DATABASE_URL is not yet configured
const DATA_DIR = path.join(process.cwd(), "data");
const FALLBACK_FILE = path.join(DATA_DIR, "registrations.json");

function ensureLocalFallback() {
  if (IS_PROD) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(FALLBACK_FILE)) {
    safeWriteLocalFile(FALLBACK_FILE, JSON.stringify([]));
  }
}

export interface TeamMember {
  name: string;
  email: string;
  phone?: string;
  role: "Leader" | "Member";
}

export interface RoundSubmissions {
  round1?: {
    domain?: string;
    problemStatement?: string;
    pptLink?: string;
    videoLink?: string;
    drivePublicConfirmed?: boolean;
    submittedAt?: string;
  };
  round2?: {
    prototypeLink?: string;
    pptLink?: string;
    videoLink?: string;
    drivePublicConfirmed?: boolean;
    submittedAt?: string;
  };
  round3?: { deckLink?: string; notes?: string; submittedAt?: string };
}

export interface PresentationSchedule {
  slotTime?: string;
  juryName?: string;
  roomName?: string;
  tableNumber?: string;
}

export interface RegistrationRecord {
  id: string;
  event_name: string;
  track?: string; // "Project Pitch" | "Idea Pitch"
  team_category?: "Regular Team" | "Women's Only Team";
  team_code?: string;
  problem_statement?: string;
  domain: string;
  team_name: string;
  leader_name: string;
  leader_email: string;
  mobile: string;
  college_name: string;
  year_of_study: string;
  department: string;
  team_size: number;
  amount_paid: number;
  payment_id: string;
  members: TeamMember[];
  email_status: "sent" | "sending" | "failed" | "pending";
  round_status?: string;
  internship_status?: "Selected" | "Under Review" | "Not Selected";
  internship_selected?: boolean;
  internship_reason?: string;
  jury_feedback?: string;
  is_past_event?: boolean;
  certificate_issued?: boolean;
  certificate_title?: string;
  certificate_issued_at?: string;
  checkin_id?: string;
  attendance_checked_in?: boolean;
  attendance_checked_in_at?: string;
  present_members?: string[];
  round_published?: boolean;
  published_round_status?: string;
  presentation_schedule?: PresentationSchedule;
  round_submissions?: RoundSubmissions;
  custom_fields?: Record<string, string>;
  refund_status?: "none" | "pending" | "refunded" | "rejected";
  refund_upi?: string;
  refund_reason?: string;
  refund_notes?: string;
  refund_payment_method?: string;
  refund_reference?: string;
  refund_amount?: number;
  refund_requested_at?: string;
  refunded_at?: string;
  submission_links?: {
    pptLink?: string;
    videoLink?: string;
    prototypeLink?: string;
    driveLink?: string;
    submittedAt?: string;
  };
  created_at: string;
}

export function deriveTeamCode(id: string, eventName: string): string {
  const prefix = String(eventName || "").toLowerCase().includes("hackpick") ? "HP" : "SP";
  const cleaned = String(id || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  const suffix = cleaned.slice(-6) || "TEAM01";
  return `${prefix}-${suffix}`;
}

export function deriveCheckinId(id: string): string {
  const cleaned = String(id || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  return `CHK-${cleaned.slice(-8) || "UGHAM01"}`;
}

export function normalizeRegistrationRecord(row: RegistrationRecord): RegistrationRecord {
  const isHackpick = String(row.event_name || "").toLowerCase().includes("hackpick");
  const isWomenDemo =
    row.id === "UGH-TEST-HP06" ||
    String(row.team_category || "").toLowerCase().includes("women") ||
    String(row.track || "").toLowerCase().includes("women");
  return {
    ...row,
    team_category:
      row.team_category || (isHackpick ? (isWomenDemo ? "Women's Only Team" : "Regular Team") : undefined),
    team_code: row.team_code || deriveTeamCode(row.id, row.event_name),
    checkin_id: row.checkin_id || deriveCheckinId(row.id),
    attendance_checked_in:
      row.attendance_checked_in !== undefined
        ? Boolean(row.attendance_checked_in)
        : row.id === "UGH-TEST-HP02",
    presentation_schedule:
      row.presentation_schedule ||
      (row.id === "UGH-TEST-HP02"
        ? {
            slotTime: "Feb 27 • 10:30 AM – 10:50 AM",
            juryName: "Dr. Arvind Narayanan & Priya K.",
            roomName: "Innovation Hall A",
            tableNumber: "Table 07",
          }
        : undefined),
  };
}

export function getEventDisplayName(eventName: string): string {
  if (eventName === "shepitch" || eventName === "shepitch_chennai") {
    return "ShePitch Chennai Edition 2";
  }
  if (eventName === "shepitch_coimbatore") {
    return "ShePitch Coimbatore Edition";
  }
  if (eventName === "hackpick") {
    return "HackPick 2026";
  }
  if (eventName.startsWith("shepitch_chennai_edition_")) {
    const num = eventName.replace("shepitch_chennai_edition_", "");
    return `ShePitch Chennai Edition ${num}`;
  }
  if (eventName.startsWith("shepitch_coimbatore_edition_")) {
    const num = eventName.replace("shepitch_coimbatore_edition_", "");
    return `ShePitch Coimbatore Edition ${num}`;
  }
  if (eventName.startsWith("hackpick_edition_")) {
    const num = eventName.replace("hackpick_edition_", "");
    return `HackPick Edition ${num}`;
  }
  return eventName.replace(/_/g, " ");
}

export const DEMO_TEST_REGISTRATIONS: RegistrationRecord[] = [
  {
    id: "UGH-TEST-SP01",
    event_name: "shepitch_chennai",
    track: "Project Pitch",
    domain: "AI",
    team_name: "NovaInnovators",
    leader_name: "Test Participant",
    leader_email: "test@ugham.com",
    mobile: "+91 98765 43210",
    college_name: "Indian Institute of Technology (IIT) Madras",
    year_of_study: "3rd Year",
    department: "Computer Science & Engineering",
    team_size: 3,
    amount_paid: 297,
    payment_id: "pay_test_iitm_sp01",
    members: [
      { name: "Test Participant", email: "test@ugham.com", phone: "+91 98765 43210", role: "Leader" },
      { name: "Aarav Sharma", email: "aarav@ugham.com", role: "Member" },
      { name: "Priya Nair", email: "priya@ugham.com", role: "Member" },
    ],
    email_status: "sent",
    round_status: "Round 2 (Prototype & Video Explanation)",
    internship_selected: true,
    internship_reason: "Shortlisted for AI Venture Track internship due to live Edge-AI inference demo.",
    jury_feedback: "Strong AI architecture and clear commercial roadmap. Proceed with working prototype video.",
    round_submissions: {
      round1: {
        pptLink: "https://drive.google.com/file/d/shepitch-novainnovators-r1-ppt",
        videoLink: "https://youtu.be/novainnovators-r1-pitch",
        submittedAt: "2026-11-23T15:20:00.000Z",
      },
      round2: {
        prototypeLink: "https://github.com/novainnovators/shepitch-ai-prototype",
        videoLink: "https://drive.google.com/file/d/novainnovators-r2-demo-video",
        submittedAt: "2026-11-24T18:10:00.000Z",
      },
    },
    created_at: "2026-11-23T10:30:00.000Z",
  },
  {
    id: "UGH-TEST-HP02",
    event_name: "hackpick",
    track: "Deep-Tech Sprint",
    domain: "CYBER SECURITY",
    team_name: "QuantumForge",
    leader_name: "Test Participant",
    leader_email: "test@ugham.com",
    mobile: "+91 98765 43210",
    college_name: "Indian Institute of Technology (IIT) Madras",
    year_of_study: "3rd Year",
    department: "Computer Science & Engineering",
    team_size: 3,
    amount_paid: 199,
    payment_id: "pay_test_iitm_hp02",
    members: [
      { name: "Test Participant", email: "test@ugham.com", phone: "+91 98765 43210", role: "Leader" },
      { name: "Vikram Menon", email: "vikram@ugham.com", role: "Member" },
      { name: "Kavya Iyer", email: "kavya@ugham.com", role: "Member" },
    ],
    email_status: "sent",
    round_status: "Round 3 (Present to Juries)",
    internship_selected: true,
    jury_feedback: "Impressive zero-trust packet inspection demo. Cleared Round 2 prototype review.",
    created_at: "2026-11-23T14:15:00.000Z",
  },
  {
    id: "UGH-TEST-SP03",
    event_name: "shepitch_chennai",
    track: "Idea Pitch",
    domain: "HEALTHCARE",
    team_name: "EcoPulse Squad",
    leader_name: "Meera Krishnan",
    leader_email: "meera@ugham.com",
    mobile: "+91 94432 11890",
    college_name: "National Institute of Technology (NIT) Trichy",
    year_of_study: "Final Year",
    department: "Biomedical Engineering",
    team_size: 4,
    amount_paid: 396,
    payment_id: "pay_test_nitt_sp03",
    members: [
      { name: "Meera Krishnan", email: "meera@ugham.com", phone: "+91 94432 11890", role: "Leader" },
      { name: "Sneha Rao", email: "sneha@ugham.com", role: "Member" },
      { name: "Ananya Das", email: "ananya@ugham.com", role: "Member" },
      { name: "Roshni Verma", email: "roshni@ugham.com", role: "Member" },
    ],
    email_status: "sent",
    round_status: "Round 1 - Not Selected (Participation Certificate)",
    internship_selected: false,
    jury_feedback: "Good clinical problem statement, but market validation and unit economics need deeper field interviews before scaling.",
    created_at: "2026-11-24T09:20:00.000Z",
  },
  {
    id: "UGH-TEST-HP04",
    event_name: "hackpick",
    track: "Deep-Tech Sprint",
    domain: "IOT",
    team_name: "VoltGrid Labs",
    leader_name: "Arjun Verma",
    leader_email: "arjun@ugham.com",
    mobile: "+91 98401 77652",
    college_name: "National Institute of Technology (NIT) Trichy",
    year_of_study: "2nd Year",
    department: "Electrical & Electronics Engineering",
    team_size: 2,
    amount_paid: 199,
    payment_id: "pay_test_nitt_hp04",
    members: [
      { name: "Arjun Verma", email: "arjun@ugham.com", phone: "+91 98401 77652", role: "Leader" },
      { name: "Siddharth Bose", email: "siddharth@ugham.com", role: "Member" },
    ],
    email_status: "sent",
    round_status: "Round 2 (Prototype & Video Explanation)",
    internship_selected: false,
    jury_feedback: "Hardware telemetry sensor calibration verified. Submit final live edge latency metrics in Round 2.",
    created_at: "2026-11-24T11:45:00.000Z",
  },
  {
    id: "UGH-TEST-SP05",
    event_name: "shepitch_chennai",
    track: "Project Pitch",
    domain: "FINTECH",
    team_name: "FinBridge Tech",
    leader_name: "Divya Sundaram",
    leader_email: "divya@ugham.com",
    mobile: "+91 97890 33214",
    college_name: "Anna University (CEG Campus)",
    year_of_study: "3rd Year",
    department: "Information Technology",
    team_size: 3,
    amount_paid: 297,
    payment_id: "pay_test_ceg_sp05",
    members: [
      { name: "Divya Sundaram", email: "divya@ugham.com", phone: "+91 97890 33214", role: "Leader" },
      { name: "Harini Raj", email: "harini@ugham.com", role: "Member" },
      { name: "Keerthana S", email: "keerthana@ugham.com", role: "Member" },
    ],
    email_status: "sent",
    round_status: "Round 3 / 4 (Offline Grand Finale)",
    internship_selected: true,
    jury_feedback: "Top finalist in FinTech track. Exceptional UPI fraud detection latency and clean architecture.",
    created_at: "2026-11-24T16:10:00.000Z",
  },
  {
    id: "UGH-TEST-HP06",
    event_name: "hackpick",
    track: "Deep-Tech Sprint",
    domain: "AGRI TECH",
    team_name: "AgriSense AI",
    leader_name: "Karthik Raja",
    leader_email: "karthik@ugham.com",
    mobile: "+91 99445 66120",
    college_name: "PSG College of Technology",
    year_of_study: "Final Year",
    department: "Robotics & Automation",
    team_size: 3,
    amount_paid: 199,
    payment_id: "pay_test_psg_hp06",
    members: [
      { name: "Karthik Raja", email: "karthik@ugham.com", phone: "+91 99445 66120", role: "Leader" },
      { name: "Nithya Shree", email: "nithya@ugham.com", role: "Member" },
      { name: "Praveen Kumar", email: "praveen@ugham.com", role: "Member" },
    ],
    email_status: "sent",
    round_status: "Round 1 (PPT & Video Submission)",
    internship_selected: false,
    jury_feedback: "Round 1 submission under initial technical screening.",
    created_at: "2026-11-25T08:40:00.000Z",
  },
  {
    id: "UGH-TEST-PAST01",
    event_name: "shepitch_chennai",
    track: "Project Pitch",
    domain: "SAAS",
    team_name: "NovaSpark (Season 1)",
    leader_name: "Test Participant",
    leader_email: "test@ugham.com",
    mobile: "+91 98765 43210",
    college_name: "Indian Institute of Technology (IIT) Madras",
    year_of_study: "2nd Year",
    department: "Computer Science & Engineering",
    team_size: 3,
    amount_paid: 297,
    payment_id: "pay_past_iitm_sp01",
    members: [
      { name: "Test Participant", email: "test@ugham.com", phone: "+91 98765 43210", role: "Leader" },
      { name: "Riya Menon", email: "riya@ugham.com", role: "Member" },
      { name: "Devika Nair", email: "devika@ugham.com", role: "Member" },
    ],
    email_status: "sent",
    round_status: "Round 3 / 4 (Offline Grand Finale)",
    internship_selected: true,
    jury_feedback: "Finalist squad from Chennai Edition 1. Recognized for scalable SaaS architecture.",
    is_past_event: true,
    certificate_issued: true,
    certificate_title: "Certificate of Excellence — Grand Finalist",
    certificate_issued_at: "2026-02-15T10:00:00.000Z",
    created_at: "2026-01-12T09:00:00.000Z",
  },
  {
    id: "UGH-TEST-PAST02",
    event_name: "hackpick",
    track: "Deep-Tech Sprint",
    domain: "CLOUD",
    team_name: "CodeVortex 2025",
    leader_name: "Test Participant",
    leader_email: "test@ugham.com",
    mobile: "+91 98765 43210",
    college_name: "Indian Institute of Technology (IIT) Madras",
    year_of_study: "2nd Year",
    department: "Computer Science & Engineering",
    team_size: 2,
    amount_paid: 199,
    payment_id: "pay_past_iitm_hp02",
    members: [
      { name: "Test Participant", email: "test@ugham.com", phone: "+91 98765 43210", role: "Leader" },
      { name: "Karan Mehta", email: "karan@ugham.com", role: "Member" },
    ],
    email_status: "sent",
    round_status: "Round 2 - Not Selected (Appreciation Certificate)",
    internship_selected: false,
    jury_feedback: "Clean cloud orchestration demo in Round 2 sprint evaluation.",
    is_past_event: true,
    certificate_issued: true,
    certificate_title: "Certificate of Appreciation — Round 2 Qualifier",
    certificate_issued_at: "2026-03-20T14:30:00.000Z",
    created_at: "2026-03-01T11:30:00.000Z",
  },
];

export async function initDb() {
  if (pool) {
    return runOnceInitialized("event_registrations_init", async () => {
      const client = await pool.connect();
      try {
        await client.query(`
          CREATE TABLE IF NOT EXISTS event_registrations (
            id VARCHAR(64) PRIMARY KEY,
            event_name VARCHAR(50) NOT NULL,
            track VARCHAR(50),
            domain VARCHAR(100) NOT NULL,
            team_name VARCHAR(150) NOT NULL,
            leader_name VARCHAR(150) NOT NULL,
            leader_email VARCHAR(150) NOT NULL,
            mobile VARCHAR(30) NOT NULL,
            college_name VARCHAR(255) NOT NULL,
            year_of_study VARCHAR(50) NOT NULL,
            department VARCHAR(150) NOT NULL,
            team_size INT NOT NULL,
            amount_paid INT NOT NULL,
            payment_id VARCHAR(100) NOT NULL,
            members JSONB NOT NULL DEFAULT '[]',
            email_status VARCHAR(50) NOT NULL DEFAULT 'pending',
            round_status VARCHAR(150),
            internship_selected BOOLEAN DEFAULT FALSE,
            jury_feedback TEXT,
            is_past_event BOOLEAN DEFAULT FALSE,
            certificate_issued BOOLEAN DEFAULT FALSE,
            certificate_title VARCHAR(255),
            certificate_issued_at TIMESTAMP WITH TIME ZONE,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
          );
        `);

        // Ensure new columns exist on legacy tables
        await client.query(`
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS round_status VARCHAR(150);
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS internship_selected BOOLEAN DEFAULT FALSE;
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS internship_reason TEXT;
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS jury_feedback TEXT;
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS is_past_event BOOLEAN DEFAULT FALSE;
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS certificate_issued BOOLEAN DEFAULT FALSE;
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS certificate_title VARCHAR(255);
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS certificate_issued_at TIMESTAMP WITH TIME ZONE;
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS round_submissions JSONB DEFAULT '{}';
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS custom_fields JSONB DEFAULT '{}';
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS team_category VARCHAR(80);
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS team_code VARCHAR(40);
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS problem_statement TEXT;
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS checkin_id VARCHAR(64);
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS attendance_checked_in BOOLEAN DEFAULT FALSE;
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS attendance_checked_in_at TIMESTAMP WITH TIME ZONE;
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS present_members JSONB DEFAULT '[]';
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS round_published BOOLEAN DEFAULT FALSE;
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS published_round_status VARCHAR(150);
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS presentation_schedule JSONB DEFAULT '{}';
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS refund_status VARCHAR(40) DEFAULT 'none';
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS refund_upi VARCHAR(120);
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS refund_reason VARCHAR(200);
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS refund_notes TEXT;
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS refund_payment_method VARCHAR(80);
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS refund_reference VARCHAR(120);
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS refund_amount INT;
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS refund_requested_at TIMESTAMP WITH TIME ZONE;
          ALTER TABLE event_registrations ADD COLUMN IF NOT EXISTS refunded_at TIMESTAMP WITH TIME ZONE;
        `);

        // One-time demo dataset seed tracker so empty cloud DB gets test colleges & squads immediately
        await client.query(`
          CREATE TABLE IF NOT EXISTS app_meta (
            key VARCHAR(64) PRIMARY KEY,
            value TEXT
          );
        `);
        const seededRes = await client.query(`SELECT value FROM app_meta WHERE key = 'demo_seeded_v3'`);
        if (seededRes.rows.length === 0) {
          for (const rec of DEMO_TEST_REGISTRATIONS) {
            await client.query(
              `INSERT INTO event_registrations (
                id, event_name, track, domain, team_name, leader_name, leader_email,
                mobile, college_name, year_of_study, department, team_size,
                amount_paid, payment_id, members, email_status, round_status, internship_selected, jury_feedback,
                is_past_event, certificate_issued, certificate_title, certificate_issued_at, created_at
              ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24)
              ON CONFLICT (id) DO NOTHING`,
              [
                rec.id,
                rec.event_name,
                rec.track || null,
                rec.domain,
                rec.team_name,
                rec.leader_name,
                rec.leader_email,
                rec.mobile,
                rec.college_name,
                rec.year_of_study,
                rec.department,
                rec.team_size,
                rec.amount_paid,
                rec.payment_id,
                JSON.stringify(rec.members),
                rec.email_status,
                rec.round_status || null,
                Boolean(rec.internship_selected),
                rec.jury_feedback || null,
                Boolean(rec.is_past_event),
                Boolean(rec.certificate_issued),
                rec.certificate_title || null,
                rec.certificate_issued_at || null,
                rec.created_at,
              ]
            );
          }
          await client.query(
            `INSERT INTO app_meta (key, value) VALUES ('demo_seeded_v3', 'true') ON CONFLICT (key) DO NOTHING`
          );
        }
      } finally {
        client.release();
      }
    }).catch((err) => {
      console.error("Aiven Postgres connection error, falling back to local storage:", err);
      throw err;
    });
  } else {
    ensureLocalFallback();
  }
}

export async function saveRegistration(record: RegistrationRecord): Promise<void> {
  const normalized = normalizeRegistrationRecord(record);
  if (pool) {
    try {
      await initDb();
      await pool.query(
        `INSERT INTO event_registrations (
          id, event_name, track, team_category, team_code, problem_statement, domain, team_name, leader_name, leader_email,
          mobile, college_name, year_of_study, department, team_size,
          amount_paid, payment_id, members, email_status, round_status, internship_selected, jury_feedback,
          is_past_event, certificate_issued, certificate_title, certificate_issued_at,
          checkin_id, attendance_checked_in, presentation_schedule, custom_fields, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, $30, $31)
        ON CONFLICT (id) DO UPDATE SET
          email_status = EXCLUDED.email_status,
          team_category = COALESCE(EXCLUDED.team_category, event_registrations.team_category),
          team_code = COALESCE(EXCLUDED.team_code, event_registrations.team_code),
          checkin_id = COALESCE(EXCLUDED.checkin_id, event_registrations.checkin_id)`,
        [
          normalized.id,
          normalized.event_name,
          normalized.track || null,
          normalized.team_category || null,
          normalized.team_code || null,
          normalized.problem_statement || null,
          normalized.domain,
          normalized.team_name,
          normalized.leader_name,
          normalized.leader_email,
          normalized.mobile,
          normalized.college_name,
          normalized.year_of_study,
          normalized.department,
          normalized.team_size,
          normalized.amount_paid,
          normalized.payment_id,
          JSON.stringify(normalized.members),
          normalized.email_status,
          normalized.round_status || "Round 1 (PPT & Video Submission)",
          Boolean(normalized.internship_selected),
          normalized.jury_feedback || null,
          Boolean(normalized.is_past_event),
          Boolean(normalized.certificate_issued),
          normalized.certificate_title || null,
          normalized.certificate_issued_at || null,
          normalized.checkin_id || null,
          Boolean(normalized.attendance_checked_in),
          JSON.stringify(normalized.presentation_schedule || {}),
          JSON.stringify(normalized.custom_fields || {}),
          normalized.created_at,
        ]
      );
      return;
    } catch (err) {
      console.error("Postgres insert error, saving to local backup:", err);
    }
  }

  // Local storage fallback
  ensureLocalFallback();
  const content = fs.readFileSync(FALLBACK_FILE, "utf-8");
  const list: RegistrationRecord[] = JSON.parse(content || "[]");
  const index = list.findIndex((r) => r.id === normalized.id);
  if (index >= 0) {
    list[index] = normalized;
  } else {
    list.unshift(normalized);
  }
  safeWriteLocalFile(FALLBACK_FILE, JSON.stringify(list, null, 2));
}

export async function getRegistrations(): Promise<RegistrationRecord[]> {
  if (pool) {
    try {
      await initDb();
      const res = await pool.query(
        `SELECT * FROM event_registrations ORDER BY created_at DESC`
      );
      return res.rows.map((row) =>
        normalizeRegistrationRecord({
          id: row.id,
          event_name: row.event_name,
          track: row.track,
          team_category: row.team_category || undefined,
          team_code: row.team_code || undefined,
          problem_statement: row.problem_statement || undefined,
          domain: row.domain,
          team_name: row.team_name,
          leader_name: row.leader_name,
          leader_email: row.leader_email,
          mobile: row.mobile,
          college_name: row.college_name,
          year_of_study: row.year_of_study,
          department: row.department,
          team_size: row.team_size,
          amount_paid: row.amount_paid,
          payment_id: row.payment_id,
          members: typeof row.members === "string" ? JSON.parse(row.members) : row.members,
          email_status: row.email_status,
          round_status: row.round_status || undefined,
          internship_selected: Boolean(row.internship_selected),
          internship_reason: row.internship_reason || undefined,
          jury_feedback: row.jury_feedback || undefined,
          is_past_event: Boolean(row.is_past_event),
          certificate_issued: Boolean(row.certificate_issued),
          certificate_title: row.certificate_title || undefined,
          certificate_issued_at: row.certificate_issued_at ? new Date(row.certificate_issued_at).toISOString() : undefined,
          checkin_id: row.checkin_id || undefined,
          attendance_checked_in: row.attendance_checked_in !== null && row.attendance_checked_in !== undefined ? Boolean(row.attendance_checked_in) : undefined,
          attendance_checked_in_at: row.attendance_checked_in_at ? new Date(row.attendance_checked_in_at).toISOString() : undefined,
          present_members: Array.isArray(row.present_members)
            ? row.present_members
            : typeof row.present_members === "string"
              ? JSON.parse(row.present_members || "[]")
              : undefined,
          round_published: Boolean(row.round_published),
          published_round_status: row.published_round_status || undefined,
          presentation_schedule:
            typeof row.presentation_schedule === "string"
              ? JSON.parse(row.presentation_schedule)
              : row.presentation_schedule && Object.keys(row.presentation_schedule).length > 0
                ? row.presentation_schedule
                : undefined,
          round_submissions:
            typeof row.round_submissions === "string"
              ? JSON.parse(row.round_submissions)
              : row.round_submissions || undefined,
          custom_fields:
            typeof row.custom_fields === "string"
              ? JSON.parse(row.custom_fields)
              : row.custom_fields || undefined,
          refund_status: row.refund_status || "none",
          refund_upi: row.refund_upi || undefined,
          refund_reason: row.refund_reason || undefined,
          refund_notes: row.refund_notes || undefined,
          refund_payment_method: row.refund_payment_method || undefined,
          refund_reference: row.refund_reference || undefined,
          refund_amount: row.refund_amount !== null && row.refund_amount !== undefined ? Number(row.refund_amount) : undefined,
          refund_requested_at: row.refund_requested_at ? new Date(row.refund_requested_at).toISOString() : undefined,
          refunded_at: row.refunded_at ? new Date(row.refunded_at).toISOString() : undefined,
          created_at: new Date(row.created_at).toISOString(),
        })
      );
    } catch (err) {
      console.error("Postgres select error, reading from local backup:", err);
    }
  }

  ensureLocalFallback();
  const content = fs.readFileSync(FALLBACK_FILE, "utf-8");
  const parsed: RegistrationRecord[] = JSON.parse(content || "[]");
  return parsed.map(normalizeRegistrationRecord);
}

export async function updateEmailStatus(
  id: string,
  status: "sent" | "sending" | "failed" | "pending"
): Promise<void> {
  if (pool) {
    try {
      await pool.query(
        `UPDATE event_registrations SET email_status = $1 WHERE id = $2`,
        [status, id]
      );
      return;
    } catch (err) {
      console.error("Postgres update status error:", err);
    }
  }

  ensureLocalFallback();
  const content = fs.readFileSync(FALLBACK_FILE, "utf-8");
  const list: RegistrationRecord[] = JSON.parse(content || "[]");
  const item = list.find((r) => r.id === id);
  if (item) {
    item.email_status = status;
    safeWriteLocalFile(FALLBACK_FILE, JSON.stringify(list, null, 2));
  }
}

export async function updateTeamStatus(
  id: string,
  updates: {
    round_status?: string;
    internship_selected?: boolean;
    internship_reason?: string;
    jury_feedback?: string;
    is_past_event?: boolean;
    certificate_issued?: boolean;
    certificate_title?: string;
    certificate_issued_at?: string;
    team_category?: "Regular Team" | "Women's Only Team";
    attendance_checked_in?: boolean;
    attendance_checked_in_at?: string;
    present_members?: string[];
    round_published?: boolean;
    published_round_status?: string;
    presentation_schedule?: PresentationSchedule;
  }
): Promise<void> {
  if (pool) {
    try {
      await initDb();
      await pool.query(
        `UPDATE event_registrations SET 
          round_status = COALESCE($1, round_status),
          internship_selected = COALESCE($2, internship_selected),
          internship_reason = COALESCE($3, internship_reason),
          jury_feedback = COALESCE($4, jury_feedback),
          is_past_event = COALESCE($5, is_past_event),
          certificate_issued = COALESCE($6, certificate_issued),
          certificate_title = COALESCE($7, certificate_title),
          certificate_issued_at = COALESCE($8, certificate_issued_at),
          team_category = COALESCE($9, team_category),
          attendance_checked_in = COALESCE($10, attendance_checked_in),
          attendance_checked_in_at = COALESCE($11, attendance_checked_in_at),
          presentation_schedule = COALESCE($12, presentation_schedule),
          present_members = COALESCE($13, present_members),
          round_published = COALESCE($14, round_published),
          published_round_status = COALESCE($15, published_round_status)
         WHERE id = $16`,
        [
          updates.round_status !== undefined ? updates.round_status : null,
          updates.internship_selected !== undefined ? updates.internship_selected : null,
          updates.internship_reason !== undefined ? updates.internship_reason : null,
          updates.jury_feedback !== undefined ? updates.jury_feedback : null,
          updates.is_past_event !== undefined ? updates.is_past_event : null,
          updates.certificate_issued !== undefined ? updates.certificate_issued : null,
          updates.certificate_title !== undefined ? updates.certificate_title : null,
          updates.certificate_issued_at !== undefined ? updates.certificate_issued_at : null,
          updates.team_category !== undefined ? updates.team_category : null,
          updates.attendance_checked_in !== undefined ? updates.attendance_checked_in : null,
          updates.attendance_checked_in_at !== undefined ? updates.attendance_checked_in_at : null,
          updates.presentation_schedule !== undefined ? JSON.stringify(updates.presentation_schedule) : null,
          updates.present_members !== undefined ? JSON.stringify(updates.present_members) : null,
          updates.round_published !== undefined ? updates.round_published : null,
          updates.published_round_status !== undefined ? updates.published_round_status : null,
          id,
        ]
      );
    } catch (err) {
      console.error("Postgres updateTeamStatus error, updating local:", err);
    }
  }

  ensureLocalFallback();
  const content = fs.readFileSync(FALLBACK_FILE, "utf-8");
  const list: RegistrationRecord[] = JSON.parse(content || "[]");
  const item = list.find((r) => r.id === id);
  if (item) {
    if (updates.round_status !== undefined) item.round_status = updates.round_status;
    if (updates.internship_selected !== undefined) item.internship_selected = updates.internship_selected;
    if (updates.internship_reason !== undefined) item.internship_reason = updates.internship_reason;
    if (updates.jury_feedback !== undefined) item.jury_feedback = updates.jury_feedback;
    if (updates.is_past_event !== undefined) item.is_past_event = updates.is_past_event;
    if (updates.certificate_issued !== undefined) item.certificate_issued = updates.certificate_issued;
    if (updates.certificate_title !== undefined) item.certificate_title = updates.certificate_title;
    if (updates.certificate_issued_at !== undefined) item.certificate_issued_at = updates.certificate_issued_at;
    if (updates.team_category !== undefined) item.team_category = updates.team_category;
    if (updates.attendance_checked_in !== undefined) item.attendance_checked_in = updates.attendance_checked_in;
    if (updates.attendance_checked_in_at !== undefined) item.attendance_checked_in_at = updates.attendance_checked_in_at;
    if (updates.present_members !== undefined) item.present_members = updates.present_members;
    if (updates.round_published !== undefined) item.round_published = updates.round_published;
    if (updates.published_round_status !== undefined) item.published_round_status = updates.published_round_status;
    if (updates.presentation_schedule !== undefined) item.presentation_schedule = updates.presentation_schedule;
    safeWriteLocalFile(FALLBACK_FILE, JSON.stringify(list, null, 2));
  }
}

export async function saveRoundSubmission(
  id: string,
  roundNumber: number,
  payload: {
    primaryLink: string;
    secondaryLink?: string;
    domain?: string;
    problemStatement?: string;
    drivePublicConfirmed?: boolean;
    notes?: string;
    submittedAt: string;
  }
): Promise<RegistrationRecord | null> {
  const all = await getRegistrations();
  const existing = all.find((r) => r.id === id);
  if (!existing) return null;

  const updatedSubmissions: NonNullable<RegistrationRecord["round_submissions"]> = {
    ...(existing.round_submissions || {}),
  };

  let nextDomain = existing.domain;
  let nextProblem = existing.problem_statement;

  if (roundNumber === 1) {
    if (payload.domain?.trim()) nextDomain = payload.domain.trim();
    if (payload.problemStatement?.trim()) nextProblem = payload.problemStatement.trim();
    updatedSubmissions.round1 = {
      domain: nextDomain,
      problemStatement: nextProblem,
      pptLink: payload.primaryLink,
      videoLink: payload.secondaryLink || undefined,
      drivePublicConfirmed: Boolean(payload.drivePublicConfirmed),
      submittedAt: payload.submittedAt,
    };
  } else if (roundNumber === 2) {
    updatedSubmissions.round2 = {
      pptLink: payload.primaryLink,
      prototypeLink: payload.primaryLink,
      videoLink: payload.secondaryLink || undefined,
      drivePublicConfirmed: Boolean(payload.drivePublicConfirmed),
      submittedAt: payload.submittedAt,
    };
  } else if (roundNumber === 3) {
    updatedSubmissions.round3 = {
      deckLink: payload.primaryLink,
      notes: payload.notes || payload.secondaryLink || undefined,
      submittedAt: payload.submittedAt,
    };
  }

  if (pool) {
    try {
      await initDb();
      await pool.query(
        `UPDATE event_registrations SET round_submissions = $1, domain = $2, problem_statement = $3 WHERE id = $4`,
        [JSON.stringify(updatedSubmissions), nextDomain, nextProblem || null, id]
      );
    } catch (err) {
      console.error("Postgres saveRoundSubmission error:", err);
    }
  }

  ensureLocalFallback();
  const content = fs.readFileSync(FALLBACK_FILE, "utf-8");
  const list: RegistrationRecord[] = JSON.parse(content || "[]");
  const idx = list.findIndex((r) => r.id === id);
  if (idx >= 0) {
    list[idx].round_submissions = updatedSubmissions;
    list[idx].domain = nextDomain;
    if (nextProblem) list[idx].problem_statement = nextProblem;
    safeWriteLocalFile(FALLBACK_FILE, JSON.stringify(list, null, 2));
  }

  return normalizeRegistrationRecord({
    ...existing,
    domain: nextDomain,
    problem_statement: nextProblem,
    round_submissions: updatedSubmissions,
  });
}

export async function joinTeamByCode(
  teamCode: string,
  member: { name: string; email: string; phone?: string }
): Promise<{ ok: boolean; error?: string; registration?: RegistrationRecord }> {
  const code = String(teamCode || "").trim().toUpperCase();
  if (!code) return { ok: false, error: "Please enter a valid team code." };

  const all = await getRegistrations();
  const target = all.find((r) => (r.team_code || "").toUpperCase() === code || r.id.toUpperCase() === code);
  if (!target) {
    return { ok: false, error: "No registered squad matched that team code." };
  }

  const normalizedEmail = member.email.trim().toLowerCase();
  const currentMembers = Array.isArray(target.members) ? [...target.members] : [];
  if (currentMembers.some((m) => (m.email || "").trim().toLowerCase() === normalizedEmail)) {
    return { ok: false, error: "This email is already a member of this squad." };
  }
  if (currentMembers.length >= 4) {
    return { ok: false, error: "Squad has already reached the maximum size of 4 members." };
  }

  const nextMembers: TeamMember[] = [
    ...currentMembers,
    {
      name: member.name.trim(),
      email: normalizedEmail,
      phone: member.phone?.trim() || undefined,
      role: "Member",
    },
  ];
  const nextSize = nextMembers.length;

  if (pool) {
    try {
      await initDb();
      await pool.query(
        `UPDATE event_registrations SET members = $1, team_size = $2 WHERE id = $3`,
        [JSON.stringify(nextMembers), nextSize, target.id]
      );
    } catch (err) {
      console.error("Postgres joinTeamByCode error:", err);
    }
  }

  ensureLocalFallback();
  const content = fs.readFileSync(FALLBACK_FILE, "utf-8");
  const list: RegistrationRecord[] = JSON.parse(content || "[]");
  const idx = list.findIndex((r) => r.id === target.id);
  if (idx >= 0) {
    list[idx].members = nextMembers;
    list[idx].team_size = nextSize;
    safeWriteLocalFile(FALLBACK_FILE, JSON.stringify(list, null, 2));
  }

  return {
    ok: true,
    registration: normalizeRegistrationRecord({
      ...target,
      members: nextMembers,
      team_size: nextSize,
    }),
  };
}

export async function deleteRegistrationsByIds(ids: string[]): Promise<number> {
  if (!Array.isArray(ids) || ids.length === 0) return 0;

  if (pool) {
    try {
      await initDb();
      await pool.query(
        `DELETE FROM event_registrations WHERE id = ANY($1::text[])`,
        [ids]
      );
    } catch (err) {
      console.error("Postgres deleteRegistrationsByIds error:", err);
    }
  }

  ensureLocalFallback();
  const content = fs.readFileSync(FALLBACK_FILE, "utf-8");
  const list: RegistrationRecord[] = JSON.parse(content || "[]");
  const idSet = new Set(ids);
  const filtered = list.filter((r) => !idSet.has(r.id));
  const deletedCount = list.length - filtered.length;
  safeWriteLocalFile(FALLBACK_FILE, JSON.stringify(filtered, null, 2));
  return deletedCount || ids.length;
}

export interface DatabaseStatus {
  connected: boolean;
  type: "PostgreSQL (Aiven Cloud)" | "Local File Storage (Fallback)";
  urlConfigured: boolean;
  host?: string;
  database?: string;
  error?: string;
  latencyMs?: number;
  mode: string;
}

export async function getDatabaseStatus(): Promise<DatabaseStatus> {
  const urlConfigured = Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim());

  if (!pool || !urlConfigured) {
    return {
      connected: false,
      type: "Local File Storage (Fallback)",
      urlConfigured: false,
      mode: "Local Mock / File Storage",
      error: "DATABASE_URL is not configured in .env.local. Saving to data/registrations.json.",
    };
  }

  const start = Date.now();
  try {
    const client = await pool.connect();
    try {
      await client.query("SELECT 1;");
      const latencyMs = Date.now() - start;
      let host = "aivencloud.com";
      let database = "defaultdb";
      try {
        const parsed = new URL(process.env.DATABASE_URL!);
        host = parsed.hostname;
        database = parsed.pathname.replace(/^\//, "");
      } catch {}

      return {
        connected: true,
        type: "PostgreSQL (Aiven Cloud)",
        urlConfigured: true,
        host,
        database,
        latencyMs,
        mode: `Aiven PostgreSQL (${latencyMs}ms)`,
      };
    } finally {
      client.release();
    }
  } catch (err: any) {
    let host = "aivencloud.com";
    try {
      const parsed = new URL(process.env.DATABASE_URL!);
      host = parsed.hostname;
    } catch {}

    return {
      connected: false,
      type: "Local File Storage (Fallback)",
      urlConfigured: true,
      host,
      mode: "Local Storage Backup Active",
      error: err.message || "Failed to reach PostgreSQL server",
    };
  }
}

export interface TeamInviteRecord {
  id: string;
  teamId: string;
  teamCode: string;
  teamName: string;
  eventName: string;
  kind: "invite" | "join_request"; // "invite": team invites email; "join_request": student requests to join via teamCode
  fromName: string;
  fromEmail: string;
  targetName: string;
  targetEmail: string;
  targetPhone?: string;
  status: "pending" | "accepted" | "declined";
  createdAt: string;
}

const INVITES_FALLBACK_FILE = path.join(DATA_DIR, "team_invites.json");

function ensureInvitesFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(INVITES_FALLBACK_FILE)) {
    safeWriteLocalFile(INVITES_FALLBACK_FILE, "[]");
  }
}

async function initInvitesDb() {
  if (!pool) return;
  return runOnceInitialized("team_invites_init", async () => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS team_invites (
        id VARCHAR(64) PRIMARY KEY,
        team_id VARCHAR(64) NOT NULL,
        team_code VARCHAR(40) NOT NULL,
        team_name VARCHAR(150) NOT NULL,
        event_name VARCHAR(80) NOT NULL,
        kind VARCHAR(30) NOT NULL,
        from_name VARCHAR(150) NOT NULL,
        from_email VARCHAR(150) NOT NULL,
        target_name VARCHAR(150) NOT NULL,
        target_email VARCHAR(150) NOT NULL,
        target_phone VARCHAR(40),
        status VARCHAR(30) NOT NULL DEFAULT 'pending',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);
  });
}

export async function getTeamInvites(): Promise<TeamInviteRecord[]> {
  if (pool) {
    try {
      await initInvitesDb();
      const res = await pool.query(`SELECT * FROM team_invites ORDER BY created_at DESC`);
      return res.rows.map((r) => ({
        id: r.id,
        teamId: r.team_id,
        teamCode: r.team_code,
        teamName: r.team_name,
        eventName: r.event_name,
        kind: r.kind,
        fromName: r.from_name,
        fromEmail: r.from_email,
        targetName: r.target_name,
        targetEmail: r.target_email,
        targetPhone: r.target_phone || undefined,
        status: r.status,
        createdAt: new Date(r.created_at).toISOString(),
      }));
    } catch (err) {
      console.error("Postgres getTeamInvites error, falling back to local:", err);
    }
  }
  ensureInvitesFile();
  return JSON.parse(fs.readFileSync(INVITES_FALLBACK_FILE, "utf-8") || "[]");
}

export async function createTeamInvite(payload: {
  teamCode: string;
  kind: "invite" | "join_request";
  fromName: string;
  fromEmail: string;
  targetName: string;
  targetEmail: string;
  targetPhone?: string;
}): Promise<{ ok: boolean; error?: string; invite?: TeamInviteRecord }> {
  const code = String(payload.teamCode || "").trim().toUpperCase();
  const all = await getRegistrations();
  const team = all.find((r) => (r.team_code || "").toUpperCase() === code || r.id.toUpperCase() === code);
  if (!team) {
    return { ok: false, error: "No team found matching that Team Code." };
  }
  const currentMembers = Array.isArray(team.members) ? team.members : [];
  if (currentMembers.length >= 4) {
    return { ok: false, error: "This team already has no remaining member seats." };
  }
  const candidateEmail =
    payload.kind === "invite"
      ? payload.targetEmail.trim().toLowerCase()
      : payload.fromEmail.trim().toLowerCase();
  if (currentMembers.some((m) => (m.email || "").toLowerCase() === candidateEmail)) {
    return { ok: false, error: "This student is already a member of the team." };
  }

  const record: TeamInviteRecord = {
    id: "INV-" + Date.now().toString(36).toUpperCase(),
    teamId: team.id,
    teamCode: team.team_code || deriveTeamCode(team.id, team.event_name),
    teamName: team.team_name,
    eventName: team.event_name,
    kind: payload.kind,
    fromName: payload.fromName.trim(),
    fromEmail: payload.fromEmail.trim().toLowerCase(),
    targetName: (payload.kind === "invite" ? payload.targetName : team.leader_name).trim(),
    targetEmail: (payload.kind === "invite" ? payload.targetEmail : team.leader_email).trim().toLowerCase(),
    targetPhone: payload.targetPhone?.trim() || undefined,
    status: "pending",
    createdAt: new Date().toISOString(),
  };

  if (pool) {
    try {
      await initInvitesDb();
      await pool.query(
        `INSERT INTO team_invites (
          id, team_id, team_code, team_name, event_name, kind, from_name, from_email, target_name, target_email, target_phone, status, created_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
        [
          record.id,
          record.teamId,
          record.teamCode,
          record.teamName,
          record.eventName,
          record.kind,
          record.fromName,
          record.fromEmail,
          record.targetName,
          record.targetEmail,
          record.targetPhone || null,
          record.status,
          record.createdAt,
        ]
      );
    } catch (err) {
      console.error("Postgres createTeamInvite error:", err);
    }
  }

  ensureInvitesFile();
  const list: TeamInviteRecord[] = JSON.parse(fs.readFileSync(INVITES_FALLBACK_FILE, "utf-8") || "[]");
  list.unshift(record);
  safeWriteLocalFile(INVITES_FALLBACK_FILE, JSON.stringify(list, null, 2));
  return { ok: true, invite: record };
}

export async function respondTeamInvite(
  inviteId: string,
  decision: "accept" | "decline"
): Promise<{ ok: boolean; error?: string; registration?: RegistrationRecord }> {
  const all = await getTeamInvites();
  const target = all.find((x) => x.id === inviteId);
  if (!target) return { ok: false, error: "Invitation not found." };

  let updatedReg: RegistrationRecord | undefined;
  if (decision === "accept") {
    const memberInfo =
      target.kind === "invite"
        ? { name: target.targetName, email: target.targetEmail, phone: target.targetPhone }
        : { name: target.fromName, email: target.fromEmail, phone: target.targetPhone };
    const joined = await joinTeamByCode(target.teamCode, memberInfo);
    if (!joined.ok) return { ok: false, error: joined.error };
    updatedReg = joined.registration;
  }

  const nextStatus: TeamInviteRecord["status"] = decision === "accept" ? "accepted" : "declined";
  if (pool) {
    try {
      await initInvitesDb();
      await pool.query(`UPDATE team_invites SET status = $1 WHERE id = $2`, [nextStatus, inviteId]);
    } catch (err) {
      console.error("Postgres respondTeamInvite error:", err);
    }
  }
  ensureInvitesFile();
  const list: TeamInviteRecord[] = JSON.parse(fs.readFileSync(INVITES_FALLBACK_FILE, "utf-8") || "[]");
  const idx = list.findIndex((x) => x.id === inviteId);
  if (idx >= 0) {
    list[idx].status = nextStatus;
    safeWriteLocalFile(INVITES_FALLBACK_FILE, JSON.stringify(list, null, 2));
  }

  return { ok: true, registration: updatedReg };
}

/* ── REFUND REQUESTS STORAGE & HELPERS ── */
export interface RefundRequestRecord {
  id: string;
  registrationId: string;
  teamName: string;
  eventName: string;
  leaderName: string;
  leaderEmail: string;
  mobile: string;
  collegeName: string;
  originalPaymentId: string;
  amount: number;
  reason: string;
  notes?: string;
  upiId: string;
  status: "pending" | "refunded" | "rejected";
  paymentMethod?: string;
  referenceId?: string;
  requestedBy: "student" | "admin";
  requestedAt: string;
  processedAt?: string;
  emailSent?: boolean;
}

const REFUNDS_FALLBACK_FILE = path.join(DATA_DIR, "refund_requests.json");

function ensureRefundsFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(REFUNDS_FALLBACK_FILE)) {
    safeWriteLocalFile(REFUNDS_FALLBACK_FILE, JSON.stringify([]));
  }
}

async function initRefundsDb() {
  if (!pool) return;
  return runOnceInitialized("refund_requests_init", async () => {
    const client = await pool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS refund_requests (
          id VARCHAR(64) PRIMARY KEY,
          registration_id VARCHAR(64) NOT NULL,
          team_name VARCHAR(150) NOT NULL,
          event_name VARCHAR(80) NOT NULL,
          leader_name VARCHAR(150) NOT NULL,
          leader_email VARCHAR(150) NOT NULL,
          mobile VARCHAR(40),
          college_name VARCHAR(255),
          original_payment_id VARCHAR(120),
          amount INT NOT NULL,
          reason VARCHAR(200) NOT NULL,
          notes TEXT,
          upi_id VARCHAR(120) NOT NULL,
          status VARCHAR(30) NOT NULL DEFAULT 'pending',
          payment_method VARCHAR(80),
          reference_id VARCHAR(120),
          requested_by VARCHAR(30) NOT NULL DEFAULT 'student',
          requested_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          processed_at TIMESTAMP WITH TIME ZONE,
          email_sent BOOLEAN DEFAULT FALSE
        );
      `);
    } finally {
      client.release();
    }
  });
}

export async function getRefundRequests(): Promise<RefundRequestRecord[]> {
  if (pool) {
    try {
      await initRefundsDb();
      const res = await pool.query(`SELECT * FROM refund_requests ORDER BY requested_at DESC`);
      return res.rows.map((r: any) => ({
        id: r.id,
        registrationId: r.registration_id,
        teamName: r.team_name,
        eventName: r.event_name,
        leaderName: r.leader_name,
        leaderEmail: r.leader_email,
        mobile: r.mobile || "",
        collegeName: r.college_name || "",
        originalPaymentId: r.original_payment_id || "",
        amount: Number(r.amount || 0),
        reason: r.reason || "",
        notes: r.notes || undefined,
        upiId: r.upi_id || "",
        status: r.status || "pending",
        paymentMethod: r.payment_method || undefined,
        referenceId: r.reference_id || undefined,
        requestedBy: r.requested_by || "student",
        requestedAt: r.requested_at ? new Date(r.requested_at).toISOString() : new Date().toISOString(),
        processedAt: r.processed_at ? new Date(r.processed_at).toISOString() : undefined,
        emailSent: Boolean(r.email_sent),
      }));
    } catch (err) {
      console.error("Postgres getRefundRequests error, using local fallback:", err);
    }
  }
  ensureRefundsFile();
  try {
    return JSON.parse(fs.readFileSync(REFUNDS_FALLBACK_FILE, "utf-8") || "[]");
  } catch {
    return [];
  }
}

export async function createRefundRequest(payload: {
  registrationId: string;
  reason: string;
  notes?: string;
  upiId: string;
  requestedBy: "student" | "admin";
}): Promise<{ ok: boolean; error?: string; refund?: RefundRequestRecord }> {
  const allRegs = await getRegistrations();
  const reg = allRegs.find((r) => r.id === payload.registrationId);
  if (!reg) return { ok: false, error: "Registration record not found." };

  if (reg.refund_status === "refunded") {
    return { ok: false, error: "This team has already been refunded." };
  }

  const existingRefunds = await getRefundRequests();
  const activePending = existingRefunds.find(
    (x) => x.registrationId === reg.id && x.status === "pending"
  );
  if (activePending) {
    return { ok: false, error: "A refund request is already pending for this team." };
  }

  const record: RefundRequestRecord = {
    id: "RFD-" + Date.now().toString(36).toUpperCase(),
    registrationId: reg.id,
    teamName: reg.team_name,
    eventName: reg.event_name,
    leaderName: reg.leader_name,
    leaderEmail: reg.leader_email,
    mobile: reg.mobile || "",
    collegeName: reg.college_name || "",
    originalPaymentId: reg.payment_id || "",
    amount: Number(reg.amount_paid || 0),
    reason: payload.reason.trim(),
    notes: payload.notes?.trim() || undefined,
    upiId: payload.upiId.trim(),
    status: "pending",
    requestedBy: payload.requestedBy,
    requestedAt: new Date().toISOString(),
  };

  if (pool) {
    try {
      await initRefundsDb();
      await initDb();
      await pool.query(
        `INSERT INTO refund_requests (
          id, registration_id, team_name, event_name, leader_name, leader_email, mobile,
          college_name, original_payment_id, amount, reason, notes, upi_id, status, requested_by, requested_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
        [
          record.id,
          record.registrationId,
          record.teamName,
          record.eventName,
          record.leaderName,
          record.leaderEmail,
          record.mobile,
          record.collegeName,
          record.originalPaymentId,
          record.amount,
          record.reason,
          record.notes || null,
          record.upiId,
          record.status,
          record.requestedBy,
          record.requestedAt,
        ]
      );
      await pool.query(
        `UPDATE event_registrations SET refund_status='pending', refund_upi=$1, refund_reason=$2, refund_notes=$3, refund_requested_at=$4 WHERE id=$5`,
        [record.upiId, record.reason, record.notes || null, record.requestedAt, reg.id]
      );
    } catch (err) {
      console.error("Postgres createRefundRequest error:", err);
    }
  }

  ensureRefundsFile();
  const list: RefundRequestRecord[] = JSON.parse(fs.readFileSync(REFUNDS_FALLBACK_FILE, "utf-8") || "[]");
  list.unshift(record);
  safeWriteLocalFile(REFUNDS_FALLBACK_FILE, JSON.stringify(list, null, 2));

  ensureLocalFallback();
  const regList: RegistrationRecord[] = JSON.parse(fs.readFileSync(FALLBACK_FILE, "utf-8") || "[]");
  const rIdx = regList.findIndex((r) => r.id === reg.id);
  if (rIdx >= 0) {
    regList[rIdx].refund_status = "pending";
    regList[rIdx].refund_upi = record.upiId;
    regList[rIdx].refund_reason = record.reason;
    regList[rIdx].refund_notes = record.notes;
    regList[rIdx].refund_requested_at = record.requestedAt;
    safeWriteLocalFile(FALLBACK_FILE, JSON.stringify(regList, null, 2));
  }

  return { ok: true, refund: record };
}

export async function completeRefundRequest(payload: {
  refundId: string;
  paymentMethod: string;
  referenceId: string;
  amount?: number;
  emailSent?: boolean;
}): Promise<{ ok: boolean; error?: string; refund?: RefundRequestRecord; registration?: RegistrationRecord }> {
  const allRefunds = await getRefundRequests();
  const target = allRefunds.find((x) => x.id === payload.refundId);
  if (!target) return { ok: false, error: "Refund request not found." };

  const processedAt = new Date().toISOString();
  const finalAmount = payload.amount !== undefined ? Number(payload.amount) : target.amount;
  const emailSent = Boolean(payload.emailSent);

  if (pool) {
    try {
      await initRefundsDb();
      await initDb();
      await pool.query(
        `UPDATE refund_requests SET status='refunded', payment_method=$1, reference_id=$2, amount=$3, processed_at=$4, email_sent=$5 WHERE id=$6`,
        [payload.paymentMethod, payload.referenceId, finalAmount, processedAt, emailSent, target.id]
      );
      await pool.query(
        `UPDATE event_registrations SET refund_status='refunded', refund_payment_method=$1, refund_reference=$2, refund_amount=$3, refunded_at=$4 WHERE id=$5`,
        [payload.paymentMethod, payload.referenceId, finalAmount, processedAt, target.registrationId]
      );
    } catch (err) {
      console.error("Postgres completeRefundRequest error:", err);
    }
  }

  ensureRefundsFile();
  const list: RefundRequestRecord[] = JSON.parse(fs.readFileSync(REFUNDS_FALLBACK_FILE, "utf-8") || "[]");
  const idx = list.findIndex((x) => x.id === target.id);
  let updatedRefund: RefundRequestRecord = {
    ...target,
    status: "refunded",
    paymentMethod: payload.paymentMethod,
    referenceId: payload.referenceId,
    amount: finalAmount,
    processedAt,
    emailSent,
  };
  if (idx >= 0) {
    list[idx] = updatedRefund;
    safeWriteLocalFile(REFUNDS_FALLBACK_FILE, JSON.stringify(list, null, 2));
  }

  ensureLocalFallback();
  const regList: RegistrationRecord[] = JSON.parse(fs.readFileSync(FALLBACK_FILE, "utf-8") || "[]");
  const rIdx = regList.findIndex((r) => r.id === target.registrationId);
  let updatedReg: RegistrationRecord | undefined;
  if (rIdx >= 0) {
    regList[rIdx].refund_status = "refunded";
    regList[rIdx].refund_payment_method = payload.paymentMethod;
    regList[rIdx].refund_reference = payload.referenceId;
    regList[rIdx].refund_amount = finalAmount;
    regList[rIdx].refunded_at = processedAt;
    updatedReg = normalizeRegistrationRecord(regList[rIdx]);
    safeWriteLocalFile(FALLBACK_FILE, JSON.stringify(regList, null, 2));
  } else {
    const allRegs = await getRegistrations();
    updatedReg = allRegs.find((r) => r.id === target.registrationId);
  }

  return { ok: true, refund: updatedRefund, registration: updatedReg };
}
