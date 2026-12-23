import fs from "fs";
import path from "path";
import { buildUghamOtpEmailHtml, buildUghamCredentialsEmailHtml } from "./otpEmailTemplate";
import { logEmailDispatch, getEmailDispatches } from "./emailLog";

const ASSETS_DIR = path.join(process.cwd(), "public", "assets", "img");

export interface ResendDispatchRecord {
  id: string;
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

export interface ResendInlineAttachment {
  filename: string;
  content: string; // base64
  content_id: string;
}

// In-memory cache so inline CID email assets load instantaneously (0ms disk I/O after first send)
let cachedOtpAttachments: ResendInlineAttachment[] | null = null;

function getOtpInlineAttachments(): ResendInlineAttachment[] {
  if (cachedOtpAttachments && cachedOtpAttachments.length === 4) {
    return cachedOtpAttachments;
  }
  const files = [
    { file: "otp-logo.png", cid: "ugham-otp-logo" },
    { file: "otp-envelope.png", cid: "ugham-otp-envelope" },
    { file: "otp-clock.png", cid: "ugham-otp-clock" },
    { file: "otp-wave-bottom.jpg", cid: "ugham-otp-wave" },
  ];
  const out: ResendInlineAttachment[] = [];
  for (const item of files) {
    const absPath = path.join(ASSETS_DIR, item.file);
    if (fs.existsSync(absPath)) {
      const buf = fs.readFileSync(absPath);
      out.push({
        filename: item.file,
        content: buf.toString("base64"),
        content_id: item.cid,
      });
    }
  }
  if (out.length === 4) cachedOtpAttachments = out;
  return out;
}

export async function logResendDispatch(entry: Omit<ResendDispatchRecord, "id" | "timestamp">) {
  return logEmailDispatch({
    provider: "resend",
    ...entry,
  });
}

export async function getResendDispatches(): Promise<ResendDispatchRecord[]> {
  return getEmailDispatches("resend");
}

/**
 * Send transactional auth/OTP/login email EXCLUSIVELY via Resend API.
 */
export async function sendViaResendEmail(params: {
  toEmail: string;
  subject: string;
  html: string;
  type: string;
  recipientName?: string;
  eventName?: string;
  teamName?: string;
  attachments?: ResendInlineAttachment[];
}): Promise<{ success: boolean; provider: "resend"; messageId?: string; error?: string }> {
  const resendKey = (process.env.RESEND_API_KEY || "").trim();
  const fromAddress =
    process.env.RESEND_FROM_EMAIL ||
    process.env.EMAIL_FROM_ADDRESS ||
    "onboarding@resend.dev";

  if (!resendKey) {
    const errMsg = "RESEND_API_KEY is not configured in .env.local. Resend API is required for OTP and login emails.";
    await logResendDispatch({
      recipientEmail: params.toEmail,
      recipientName: params.recipientName,
      subject: params.subject,
      type: params.type,
      eventName: params.eventName || "UGHAM Auth",
      teamName: params.teamName,
      status: "failed",
      error: errMsg,
    });
    return { success: false, provider: "resend", error: errMsg };
  }

  const maxRetries = 2;
  let lastError = "Resend API request failed";
  const payload: Record<string, any> = {
    from: `UGHAM <${fromAddress}>`,
    to: [params.toEmail],
    subject: params.subject,
    html: params.html,
  };
  if (params.attachments && params.attachments.length > 0) {
    payload.attachments = params.attachments;
  }

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10_000);
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      }).finally(() => clearTimeout(timeoutId));

      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        await logResendDispatch({
          recipientEmail: params.toEmail,
          recipientName: params.recipientName,
          subject: params.subject,
          type: params.type,
          eventName: params.eventName || "UGHAM Auth",
          teamName: params.teamName,
          status: "sent",
          messageId: data?.id,
        });
        return { success: true, provider: "resend", messageId: data?.id };
      }

      lastError = await res.text().catch(() => "Resend API request failed");
      // Only retry transient 429 or 5xx responses
      if (res.status !== 429 && res.status < 500) break;
    } catch (err: any) {
      lastError = err?.message || "Resend API network error";
    }

    if (attempt < maxRetries) {
      const backoff = Math.pow(2, attempt + 1) * 350 + Math.floor(Math.random() * 150);
      await new Promise((r) => setTimeout(r, backoff));
    }
  }

  await logResendDispatch({
    recipientEmail: params.toEmail,
    recipientName: params.recipientName,
    subject: params.subject,
    type: params.type,
    eventName: params.eventName || "UGHAM Auth",
    teamName: params.teamName,
    status: "failed",
    error: lastError,
  });
  return { success: false, provider: "resend", error: lastError };
}

export async function sendOtpEmailViaResend(params: {
  toEmail: string;
  otp: string;
  expiryMinutes?: number;
  purpose?: string;
}): Promise<{ success: boolean; provider: "resend"; error?: string }> {
  const expiryMinutes = params.expiryMinutes ?? 10;
  const attachments = getOtpInlineAttachments();
  const useCid = attachments.length === 4;
  const html = buildUghamOtpEmailHtml({
    otp: params.otp,
    expiryMinutes,
    useCid,
  });
  const subject = `${params.otp} — Verify Your Email | UGHAM`;

  return sendViaResendEmail({
    toEmail: params.toEmail,
    subject,
    html,
    type: params.purpose || "OTP Verification",
    eventName: "UGHAM Auth",
    teamName: "Security Verification",
    attachments: useCid ? attachments : undefined,
  });
}

export async function sendCredentialsEmailViaResend(params: {
  toEmail: string;
  name: string;
  password: string;
  loginUrl?: string;
}): Promise<{ success: boolean; provider: "resend"; error?: string }> {
  const attachments = getOtpInlineAttachments().filter(
    (a) => a.content_id !== "ugham-otp-clock"
  );
  const useCid = attachments.length === 3;
  const html = buildUghamCredentialsEmailHtml({
    name: params.name,
    email: params.toEmail,
    password: params.password,
    loginUrl: params.loginUrl,
    useCid,
  });

  return sendViaResendEmail({
    toEmail: params.toEmail,
    recipientName: params.name,
    subject: "Welcome to UGHAM — Your Account Credentials",
    html,
    type: "Signup Credentials",
    eventName: "UGHAM Student Portal",
    teamName: params.name,
    attachments: useCid ? attachments : undefined,
  });
}
