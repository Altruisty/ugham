import { pgPool as pool, runOnceInitialized } from "./pgPool";

export interface EmailDispatchRow {
  id: string;
  provider: "brevo" | "resend";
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

async function initEmailDispatchesTable() {
  if (!pool) return;
  return runOnceInitialized("email_dispatches_init", async () => {
    const client = await pool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS email_dispatches (
          id VARCHAR(80) PRIMARY KEY,
          provider VARCHAR(20) NOT NULL DEFAULT 'brevo',
          recipient_email VARCHAR(180) NOT NULL,
          recipient_name VARCHAR(150) DEFAULT '',
          subject VARCHAR(300) NOT NULL,
          mail_type VARCHAR(80) DEFAULT '',
          event_name VARCHAR(180) DEFAULT '',
          team_name VARCHAR(180) DEFAULT '',
          status VARCHAR(30) NOT NULL DEFAULT 'sent',
          message_id VARCHAR(180) DEFAULT '',
          error_text TEXT DEFAULT '',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);
    } finally {
      client.release();
    }
  });
}

export async function insertEmailDispatchPg(row: EmailDispatchRow): Promise<void> {
  if (!pool) return;
  try {
    await initEmailDispatchesTable();
    await pool.query(
      `INSERT INTO email_dispatches
       (id, provider, recipient_email, recipient_name, subject, mail_type, event_name, team_name, status, message_id, error_text, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       ON CONFLICT (id) DO NOTHING`,
      [
        row.id,
        row.provider,
        row.recipientEmail,
        row.recipientName || "",
        row.subject.slice(0, 300),
        (row.type || "").slice(0, 80),
        (row.eventName || "").slice(0, 180),
        (row.teamName || "").slice(0, 180),
        row.status,
        row.messageId || "",
        row.error || "",
        row.timestamp,
      ]
    );
  } catch (err) {
    console.warn("[emailLogStore] insert error:", (err as any)?.message || err);
  }
}

export async function listEmailDispatchesPg(
  provider: "brevo" | "resend",
  limit = 200
): Promise<EmailDispatchRow[]> {
  if (!pool) return [];
  try {
    await initEmailDispatchesTable();
    const res = await pool.query(
      `SELECT id, provider, recipient_email, recipient_name, subject, mail_type, event_name, team_name, status, message_id, error_text, created_at
       FROM email_dispatches
       WHERE provider = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [provider, Math.min(500, Math.max(1, limit))]
    );
    return res.rows.map((r) => ({
      id: r.id,
      provider: r.provider,
      recipientEmail: r.recipient_email,
      recipientName: r.recipient_name || "",
      subject: r.subject,
      type: r.mail_type || "Transactional Notice",
      eventName: r.event_name || "UGHAM Events",
      teamName: r.team_name || "",
      status: r.status === "failed" ? "failed" : "sent",
      messageId: r.message_id || undefined,
      error: r.error_text || undefined,
      timestamp: new Date(r.created_at).toISOString(),
    }));
  } catch (err) {
    console.warn("[emailLogStore] list error:", (err as any)?.message || err);
    return [];
  }
}

export async function deleteEmailDispatchesPg(ids: string[]): Promise<void> {
  if (!pool || ids.length === 0) return;
  try {
    await initEmailDispatchesTable();
    await pool.query(
      `DELETE FROM email_dispatches WHERE id = ANY($1::text[]) OR recipient_email = ANY($1::text[])`,
      [ids]
    );
  } catch (err) {
    console.warn("[emailLogStore] delete error:", (err as any)?.message || err);
  }
}
