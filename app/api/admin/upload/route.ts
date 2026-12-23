import { NextResponse } from "next/server";
import path from "path";
import { uploadToR2, getR2Config } from "@/lib/r2";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const ALLOWED_EXTS = new Set([
  ".pdf",
  ".doc",
  ".docx",
  ".ppt",
  ".pptx",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".svg",
]);

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit({ key: `admin_upload:${ip}`, limit: 30, windowMs: 60_000 });
    if (!rl.allowed) {
      return NextResponse.json(
        { success: false, error: `Too many uploads. Retry in ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const category = String(formData.get("category") || "documents").replace(/[^a-zA-Z0-9_-]/g, "");
    const eventScope = String(formData.get("eventScope") || "general").replace(/[^a-zA-Z0-9_-]/g, "");

    if (!file) {
      return NextResponse.json({ success: false, error: "No file provided." }, { status: 400 });
    }

    const safeExt = path.extname(file.name || "").toLowerCase().replace(/[^a-z0-9.]/g, "");
    if (!ALLOWED_EXTS.has(safeExt)) {
      return NextResponse.json(
        {
          success: false,
          error: `Unsupported file type "${safeExt || "unknown"}". Allowed: PDF, DOC, DOCX, PPT, PPTX, PNG, JPG, JPEG, WEBP.`,
        },
        { status: 400 }
      );
    }

    const r2Cfg = getR2Config();
    if (!r2Cfg.configured) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Cloudflare R2 credentials are missing. Please configure R2 keys in environment variables.",
        },
        { status: 500 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    if (buffer.length === 0) {
      return NextResponse.json({ success: false, error: "Uploaded file is empty." }, { status: 400 });
    }
    if (buffer.length > 25 * 1024 * 1024) {
      return NextResponse.json({ success: false, error: "File exceeds 25MB limit." }, { status: 400 });
    }

    const safeBase = path
      .basename(file.name || "asset", path.extname(file.name || ""))
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 40);

    const filename = `${safeBase}_${Date.now()}${safeExt}`;
    const objectKey = `${eventScope}/${category}/${filename}`;

    const uploaded = await uploadToR2({
      key: objectKey,
      body: buffer,
      contentType: file.type || "application/octet-stream",
    });

    return NextResponse.json({
      success: true,
      storage: "cloudflare-r2",
      key: uploaded.key,
      url: uploaded.url,
      fileName: file.name,
      size: buffer.length,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Cloudflare R2 upload failed." },
      { status: 500 }
    );
  }
}
