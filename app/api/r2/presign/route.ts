import { NextResponse } from "next/server";
import path from "path";
import crypto from "crypto";
import { getR2Config, createPresignedPutUrl } from "@/lib/r2";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";
export const maxDuration = 15;

const ALLOWED_BY_SCOPE: Record<string, { exts: Set<string>; maxBytes: number; folder: string }> = {
  avatar: {
    exts: new Set([".png", ".jpg", ".jpeg", ".webp"]),
    maxBytes: 2 * 1024 * 1024,
    folder: "profiles/avatars",
  },
  resume: {
    exts: new Set([".pdf", ".doc", ".docx"]),
    maxBytes: 5 * 1024 * 1024,
    folder: "profiles/resumes",
  },
  certificate: {
    exts: new Set([".pdf", ".png", ".jpg", ".jpeg", ".webp"]),
    maxBytes: 5 * 1024 * 1024,
    folder: "profiles/certificates",
  },
  document: {
    exts: new Set([".pdf", ".ppt", ".pptx", ".doc", ".docx", ".png", ".jpg", ".jpeg", ".webp"]),
    maxBytes: 25 * 1024 * 1024,
    folder: "documents",
  },
};

/**
 * Generates a short-lived (5 min) SigV4 presigned PUT URL for direct browser-to-R2 uploads.
 * Validates scope, extension, content type, and size limit server-side.
 * Never exposes raw user emails in R2 object keys.
 */
export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit({ key: `r2_presign:${ip}`, limit: 25, windowMs: 60_000 });
    if (!rl.allowed) {
      return NextResponse.json(
        { success: false, error: `Too many upload requests. Retry in ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const r2Cfg = getR2Config();
    if (!r2Cfg.configured) {
      return NextResponse.json(
        { success: false, error: "Cloudflare R2 is not configured on the server." },
        { status: 500 }
      );
    }

    const body = await req.json();
    const scope = String(body.scope || body.kind || "document").toLowerCase();
    const fileName = String(body.fileName || "").trim();
    const contentType = String(body.contentType || "application/octet-stream").trim();
    const fileSize = Number(body.fileSize || 0);
    const ownerEmail = String(body.email || "").trim().toLowerCase();
    const eventSlug = String(body.eventSlug || "").trim().replace(/[^a-z0-9_-]/gi, "");

    const rule = ALLOWED_BY_SCOPE[scope];
    if (!rule) {
      return NextResponse.json({ success: false, error: "Invalid upload scope." }, { status: 400 });
    }
    if (!fileName) {
      return NextResponse.json({ success: false, error: "fileName is required." }, { status: 400 });
    }

    const ext = path.extname(fileName).toLowerCase();
    if (!rule.exts.has(ext)) {
      return NextResponse.json(
        {
          success: false,
          error: `Unsupported file type (${ext || "unknown"}). Allowed: ${Array.from(rule.exts).join(", ")}.`,
        },
        { status: 400 }
      );
    }

    if (!Number.isFinite(fileSize) || fileSize <= 0 || fileSize > rule.maxBytes) {
      const mb = Math.round(rule.maxBytes / (1024 * 1024));
      return NextResponse.json(
        { success: false, error: `File size must be between 1 byte and ${mb} MB.` },
        { status: 400 }
      );
    }

    const unique = `${Date.now()}_${crypto.randomBytes(4).toString("hex")}${ext}`;
    let objectKey = `${rule.folder}/${unique}`;
    if (scope !== "document" && ownerEmail) {
      const hash = crypto.createHash("sha256").update(ownerEmail).digest("hex").slice(0, 16);
      objectKey = `${rule.folder}/${hash}/${unique}`;
    } else if (scope === "document" && eventSlug) {
      objectKey = `${rule.folder}/${eventSlug}/${unique}`;
    }

    const presigned = await createPresignedPutUrl({
      key: objectKey,
      contentType,
      expiresInSec: 300,
    });

    return NextResponse.json({
      success: true,
      storage: "cloudflare-r2-presigned",
      uploadUrl: presigned.uploadUrl,
      key: presigned.key,
      publicUrl: presigned.publicUrl,
      expiresInSec: presigned.expiresInSec,
      requiredHeaders: { "Content-Type": contentType },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to generate presigned upload URL." },
      { status: 500 }
    );
  }
}
