import fs from "fs";
import path from "path";
import { pgPool as pool, runOnceInitialized } from "./pgPool";
import { TeamMember } from "./db";

export interface RegistrationDraft {
  eventName: string;
  track?: string;
  teamCategory?: string;
  domain: string;
  teamName: string;
  leaderName: string;
  leaderEmail: string;
  mobile: string;
  collegeName: string;
  yearOfStudy: string;
  department: string;
  teamSize: number;
  members: TeamMember[];
  customFields?: Record<string, string>;
}

export interface PendingRegistrationRecord {
  orderId: string;
  amountPaise: number;
  currency: string;
  draft: RegistrationDraft;
  status: "pending" | "completed";
  registrationId?: string;
  paymentId?: string;
  createdAt: string;
  completedAt?: string;
}

const IS_PROD = process.env.NODE_ENV === "production";
const DATA_DIR = path.join(process.cwd(), "data");
const PENDING_FILE = path.join(DATA_DIR, "pending_registrations.json");

function readLocalPending(): Record<string, PendingRegistrationRecord> {
  if (IS_PROD) return {};
  try {
    if (!fs.existsSync(PENDING_FILE)) return {};
    return JSON.parse(fs.readFileSync(PENDING_FILE, "utf-8") || "{}") || {};
  } catch {
    return {};
  }
}

function writeLocalPending(map: Record<string, PendingRegistrationRecord>): void {
  if (IS_PROD) return;
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(PENDING_FILE, JSON.stringify(map, null, 2), "utf-8");
  } catch {}
}

async function initPendingTable() {
  if (!pool) return;
  return runOnceInitialized("pending_registrations_init", async () => {
    const client = await pool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS pending_registrations (
          order_id VARCHAR(120) PRIMARY KEY,
          amount_paise INTEGER NOT NULL,
          currency VARCHAR(12) NOT NULL DEFAULT 'INR',
          payload JSONB NOT NULL,
          status VARCHAR(30) NOT NULL DEFAULT 'pending',
          registration_id VARCHAR(64),
          payment_id VARCHAR(120),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          completed_at TIMESTAMP WITH TIME ZONE
        );
      `);
    } finally {
      client.release();
    }
  });
}

export async function savePendingRegistration(params: {
  orderId: string;
  amountPaise: number;
  currency?: string;
  draft: RegistrationDraft;
}): Promise<void> {
  const now = new Date().toISOString();
  const currency = (params.currency || "INR").toUpperCase();

  if (pool) {
    try {
      await initPendingTable();
      await pool.query(
        `INSERT INTO pending_registrations (order_id, amount_paise, currency, payload, status, created_at)
         VALUES ($1, $2, $3, $4, 'pending', $5)
         ON CONFLICT (order_id) DO UPDATE SET
           amount_paise = EXCLUDED.amount_paise,
           currency = EXCLUDED.currency,
           payload = EXCLUDED.payload`,
        [params.orderId, params.amountPaise, currency, JSON.stringify(params.draft), now]
      );
      return;
    } catch (err) {
      console.error("Postgres savePendingRegistration error:", err);
      if (IS_PROD) throw err;
    }
  }

  const map = readLocalPending();
  map[params.orderId] = {
    orderId: params.orderId,
    amountPaise: params.amountPaise,
    currency,
    draft: params.draft,
    status: "pending",
    createdAt: now,
  };
  writeLocalPending(map);
}

export async function getPendingRegistration(
  orderId: string
): Promise<PendingRegistrationRecord | null> {
  if (!orderId) return null;

  if (pool) {
    try {
      await initPendingTable();
      const res = await pool.query(
        `SELECT order_id, amount_paise, currency, payload, status, registration_id, payment_id, created_at, completed_at
         FROM pending_registrations WHERE order_id = $1`,
        [orderId]
      );
      if (!res.rows[0]) return null;
      const r = res.rows[0];
      return {
        orderId: r.order_id,
        amountPaise: Number(r.amount_paise),
        currency: r.currency || "INR",
        draft: typeof r.payload === "string" ? JSON.parse(r.payload) : r.payload,
        status: r.status === "completed" ? "completed" : "pending",
        registrationId: r.registration_id || undefined,
        paymentId: r.payment_id || undefined,
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : "",
        completedAt: r.completed_at ? new Date(r.completed_at).toISOString() : undefined,
      };
    } catch (err) {
      console.error("Postgres getPendingRegistration error:", err);
      if (IS_PROD) throw err;
    }
  }

  const map = readLocalPending();
  return map[orderId] || null;
}

export async function markPendingRegistrationCompleted(params: {
  orderId: string;
  registrationId: string;
  paymentId: string;
}): Promise<void> {
  const now = new Date().toISOString();
  if (pool) {
    try {
      await initPendingTable();
      await pool.query(
        `UPDATE pending_registrations
         SET status = 'completed',
             registration_id = $2,
             payment_id = $3,
             completed_at = COALESCE(completed_at, $4)
         WHERE order_id = $1`,
        [params.orderId, params.registrationId, params.paymentId, now]
      );
      return;
    } catch (err) {
      console.error("Postgres markPendingRegistrationCompleted error:", err);
      if (IS_PROD) throw err;
    }
  }

  const map = readLocalPending();
  if (map[params.orderId]) {
    map[params.orderId] = {
      ...map[params.orderId],
      status: "completed",
      registrationId: params.registrationId,
      paymentId: params.paymentId,
      completedAt: now,
    };
    writeLocalPending(map);
  }
}
