import fs from "fs";
import path from "path";
import { pgPool, isPgAvailable, markPgHealthy, markPgUnavailable, runOnceInitialized } from "./pgPool";

export type EmailProvider = "brevo" | "resend";

export interface EmailDispatchRecord {
  id: string;
  provider: EmailProvider;
  recipientEmail: string;
  recipientName?: string;
  subject: string;
  type: string;
  eventName: string;
  teamName?: string;
  status: "sent" | "failed";
  messageId?: string;
  error?: string;
  timestamp: string;
}

const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = path.join(process.cwd(), "data");
const FALLBACK_FILES: Record<EmailProvider, string> = {
  brevo: path.join(DATA_DIR, "brevo_dispatches.json"),
  resend: path.join(DATA_DIR, "resend_dispatches.json"),
};

// Lightweight in-memory fallback ring buffer when Postgres is temporarily unreachable on serverless
const g = globalThis as typeof globalThis & {
  __ughamEmailLogMem?: Record<EmailProvider, EmailDispatchRecord[]>;
};

function getMem(provider: EmailProvider): EmailDispatchRecord[] {
  if (!g.__ughamEmailLogMem) g.__ughamEmailLogMem = { brevo: [], resend: [] };
  return g.__ughamEmailLogMem[provider];
}

async function initEmailDispatchesTable() {
  if (!pgPool) return;
  return runOnceInitialized("email_dispatches_init", async () => {
    await pgPool!.query(`
      CREATE TABLE IF NOT EXISTS email_dispatches (
        id VARCHAR(120) PRIMARY KEY,
        provider VARCHAR(30) NOT NULL DEFAULT 'brevo',
        recipient_email VARCHAR(255) NOT NULL,
        recipient_name VARCHAR(255) DEFAULT '',
        subject VARCHAR(500) NOT NULL,
        mail_type VARCHAR(150) DEFAULT '',
        event_name VARCHAR(255) DEFAULT '',
        team_name VARCHAR(255) DEFAULT '',
        status VARCHAR(20) NOT NULL DEFAULT 'sent',
        message_id VARCHAR(255) DEFAULT '',
        error_text TEXT DEFAULT '',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_email_dispatches_provider_created
        ON email_dispatches (provider, created_at DESC);
    `);
  });
}

function readLocalFallback(provider: EmailProvider): EmailDispatchRecord[] {
  try {
    const file = FALLBACK_FILES[provider];
    if (!fs.existsSync(file)) return getMem(provider);
    const parsed = JSON.parse(fs.readFileSync(file, "utf-8") || "[]");
    if (!Array.isArray(parsed)) return getMem(provider);
    return parsed.map((d: any) => ({
      id: String(d.id || ""),
      provider,
      recipientEmail: String(d.recipientEmail || ""),
      recipientName: d.recipientName || "",
      subject: String(d.subject || ""),
      type: d.type || "Transactional Notice",
      eventName: d.eventName || "UGHAM Events",
      teamName: d.teamName || "",
      status: d.status === "failed" ? "failed" : "sent",
      messageId: d.messageId || "",
      error: d.error || "",
      timestamp: d.timestamp || new Date().toISOString(),
    }));
  } catch {
    return getMem(provider);
  }
}

export async function logEmailDispatch(
  entry: Omit<EmailDispatchRecord, "id" | "timestamp">
): Promise<EmailDispatchRecord> {
  const prefix = entry.provider === "resend" ? "resend" : "disp";
  const record: EmailDispatchRecord = {
    id: `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    provider: entry.provider,
    recipientEmail: entry.recipientEmail,
    recipientName: entry.recipientName || entry.recipientEmail.split("@")[0],
    subject: entry.subject,
    type: entry.type || "Transactional Notice",
    eventName: entry.eventName || "UGHAM Events",
    teamName: entry.teamName || "",
    status: entry.status,
    messageId: entry.messageId || "",
    error: entry.error || "",
    timestamp: new Date().toISOString(),
  };

  if (pgPool && isPgAvailable()) {
    try {
      await initEmailDispatchesTable();
      await pgPool.query(
        `INSERT INTO email_dispatches (
          id, provider, recipient_email, recipient_name, subject,
          mail_type, event_name, team_name, status, message_id, error_text, created_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
        ON CONFLICT (id) DO NOTHING`,
        [
          record.id,
          record.provider,
          record.recipientEmail.slice(0, 255),
          (record.recipientName || "").slice(0, 255),
          record.subject.slice(0, 500),
          (record.type || "").slice(0, 150),
          (record.eventName || "").slice(0, 255),
          (record.teamName || "").slice(0, 255),
          record.status,
          (record.messageId || "").slice(0, 255),
          record.error || "",
          record.timestamp,
        ]
      );
      markPgHealthy();
      return record;
    } catch (err: any) {
      markPgUnavailable(err);
    }
  }

  // Fallback only in memory on Vercel serverless (never write ephemeral JSON on Vercel)
  const mem = getMem(record.provider);
  mem.unshift(record);
  if (mem.length > 500) mem.length = 500;

  if (!isServerless) {
    try {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      const current = readLocalFallback(record.provider);
      const next = [record, ...current.filter((d) => d.id !== record.id)].slice(0, 1000);
      fs.writeFileSync(FALLBACK_FILES[record.provider], JSON.stringify(next, null, 2), "utf-8");
    } catch {
      // Ignore local FS fallback errors
    }
  }

  return record;
}

export async function getEmailDispatches(
  provider: EmailProvider,
  limit = 500
): Promise<EmailDispatchRecord[]> {
  if (pgPool && isPgAvailable()) {
    try {
      await initEmailDispatchesTable();
      const res = await pgPool.query(
        `SELECT id, provider, recipient_email, recipient_name, subject,
                mail_type, event_name, team_name, status, message_id, error_text, created_at
         FROM email_dispatches
         WHERE provider = $1
         ORDER BY created_at DESC
         LIMIT $2`,
        [provider, Math.min(Math.max(1, limit), 2000)]
      );
      markPgHealthy();
      return res.rows.map((r: any) => ({
        id: r.id,
        provider: r.provider === "resend" ? "resend" : "brevo",
        recipientEmail: r.recipient_email,
        recipientName: r.recipient_name || "",
        subject: r.subject,
        type: r.mail_type || "Transactional Notice",
        eventName: r.event_name || "UGHAM Events",
        teamName: r.team_name || "",
        status: r.status === "failed" ? "failed" : "sent",
        messageId: r.message_id || "",
        error: r.error_text || "",
        timestamp: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
      }));
    } catch (err: any) {
      markPgUnavailable(err);
    }
  }

  return readLocalFallback(provider).slice(0, limit);
}

export async function deleteEmailDispatchesByIds(
  provider: EmailProvider,
  ids: string[]
): Promise<EmailDispatchRecord[]> {
  if (!Array.isArray(ids) || ids.length === 0) {
    return getEmailDispatches(provider);
  }

  if (pgPool && isPgAvailable()) {
    try {
      await initEmailDispatchesTable();
      await pgPool.query(
        `DELETE FROM email_dispatches
         WHERE provider = $1 AND (id = ANY($2::text[]) OR recipient_email = ANY($2::text[]))`,
        [provider, ids]
      );
      markPgHealthy();
      return getEmailDispatches(provider);
    } catch (err: any) {
      markPgUnavailable(err);
    }
  }

  const idSet = new Set(ids);
  const mem = getMem(provider);
  const filteredMem = mem.filter((d) => !idSet.has(d.id) && !idSet.has(d.recipientEmail));
  mem.length = 0;
  mem.push(...filteredMem);

  if (!isServerless) {
    try {
      const file = FALLBACK_FILES[provider];
      if (fs.existsSync(file)) {
        const current = readLocalFallback(provider);
        const filtered = current.filter((d) => !idSet.has(d.id) && !idSet.has(d.recipientEmail));
        fs.writeFileSync(file, JSON.stringify(filtered, null, 2), "utf-8");
        return filtered;
      }
    } catch {
      // ignore
    }
  }

  return filteredMem;
}
