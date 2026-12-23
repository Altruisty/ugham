import { NextResponse } from "next/server";
import path from "path";
import { uploadToR2, getR2Config } from "@/lib/r2";
import { requireRole } from "@/lib/session";
import { validateUploadMagicBytes } from "@/lib/validation";

export const dynamic = "force-dynamic";

const ALLOWED_EXTS = new Set([".pdf", ".png", ".jpg", ".jpeg", ".webp", ".ppt", ".pptx", ".doc", ".docx"]);

export async function POST(req: Request) {
  const auth = requireRole(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const category = String(formData.get("category") || "documents").replace(/[^a-zA-Z0-9_-]/g, "");
    const eventScope = String(formData.get("eventScope") || "general").replace(/[^a-zA-Z0-9_-]/g, "");

    if (!file) {
      return NextResponse.json({ success: false, error: "No file provided." }, { status: 400 });
    }

    const r2Cfg = getR2Config();
    if (!r2Cfg.configured) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Cloudflare R2 credentials are missing. Please fill R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, and R2_PUBLIC_URL in .env.local.",
        },
        { status: 500 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    if (buffer.length > 25 * 1024 * 1024) {
      return NextResponse.json({ success: false, error: "File exceeds 25MB limit." }, { status: 400 });
    }

    const safeExt = path.extname(file.name || "").replace(/[^a-zA-Z0-9.]/g, "").toLowerCase();
    if (!safeExt || !ALLOWED_EXTS.has(safeExt)) {
      return NextResponse.json(
        {
          success: false,
          error: `Unsupported file type "${safeExt || "unknown"}". Allowed: PDF, PNG, JPG, WebP, PPT, PPTX, DOC, DOCX.`,
        },
        { status: 400 }
      );
    }

    const magicCheck = validateUploadMagicBytes(buffer, safeExt);
    if (!magicCheck.ok) {
      return NextResponse.json(
        { success: false, error: magicCheck.error || "File signature validation failed." },
        { status: 400 }
      );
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
      { success: false, error: err.message || "Cloudflare R2 upload failed." },
      { status: 500 }
    );
  }
}
