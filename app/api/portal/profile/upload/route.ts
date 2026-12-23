import { NextResponse } from "next/server";
import path from "path";
import crypto from "crypto";
import { uploadToR2, getR2Config } from "@/lib/r2";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const ALLOWED_AVATAR_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp"]);
const ALLOWED_RESUME_EXTS = new Set([".pdf", ".doc", ".docx"]);

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit({ key: `profile_upload:${ip}`, limit: 15, windowMs: 60_000 });
    if (!rl.allowed) {
      return NextResponse.json(
        { success: false, error: `Too many uploads. Retry in ${rl.retryAfterSec}s.` },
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

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const kind = String(formData.get("kind") || "avatar").toLowerCase();
    const email = String(formData.get("email") || "").trim().toLowerCase();

    if (!file || !email || !email.includes("@")) {
      return NextResponse.json(
        { success: false, error: "Valid email and file are required." },
        { status: 400 }
      );
    }

    const ext = path.extname(file.name || "").toLowerCase();
    const isAvatar = kind === "avatar";
    const allowed = isAvatar ? ALLOWED_AVATAR_EXTS : ALLOWED_RESUME_EXTS;
    const maxBytes = isAvatar ? 2 * 1024 * 1024 : 5 * 1024 * 1024;

    if (!allowed.has(ext)) {
      return NextResponse.json(
        {
          success: false,
          error: isAvatar
            ? "Only PNG, JPG, JPEG, or WEBP images are allowed for profile photos."
            : "Only PDF, DOC, or DOCX files are allowed for resumes.",
        },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    if (buffer.length === 0 || buffer.length > maxBytes) {
      return NextResponse.json(
        {
          success: false,
          error: isAvatar ? "Profile image must be under 2 MB." : "Resume must be under 5 MB.",
        },
        { status: 400 }
      );
    }

    // Hash email so R2 object keys never expose raw user emails
    const emailHash = crypto.createHash("sha256").update(email).digest("hex").slice(0, 16);
    const folder = isAvatar ? "avatars" : "resumes";
    const safeName = `${Date.now()}${ext}`;
    const objectKey = `profiles/${folder}/${emailHash}/${safeName}`;

    const uploaded = await uploadToR2({
      key: objectKey,
      body: buffer,
      contentType: file.type || "application/octet-stream",
    });

    return NextResponse.json({
      success: true,
      storage: "cloudflare-r2",
      url: uploaded.url,
      fileName: file.name,
      size: buffer.length,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed uploading profile file." },
      { status: 500 }
    );
  }
}
