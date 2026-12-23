import { NextResponse } from "next/server";
import path from "path";
import { getFromR2, getR2Config } from "@/lib/r2";
import { getSessionFromRequest } from "@/lib/session";
import { isSafeR2Key, isPrivateR2Key } from "@/lib/validation";

export const dynamic = "force-dynamic";

const MIME_BY_EXT: Record<string, string> = {
  ".pdf": "application/pdf",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
};

function canAccessPrivateKey(key: string, session: ReturnType<typeof getSessionFromRequest>): boolean {
  if (!session) return false;
  if (session.role === "admin" || session.role === "college") return true;
  // Private student keys should be scoped under <prefix>/<email_or_safe_slug>/...
  const lowerKey = key.toLowerCase();
  const safeSub = session.sub.toLowerCase().replace(/[^a-z0-9@._-]/g, "_");
  const slugSub = session.sub.toLowerCase().replace(/[^a-z0-9]/g, "_");
  return lowerKey.includes(`/${safeSub}/`) || lowerKey.includes(`/${slugSub}/`) || lowerKey.includes(safeSub);
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const key = (searchParams.get("key") || "").trim().replace(/^\/+/, "");
    const forceDownload = searchParams.get("download") === "1";

    if (!isSafeR2Key(key)) {
      return NextResponse.json({ success: false, error: "Invalid object key." }, { status: 400 });
    }

    const isPrivate = isPrivateR2Key(key);
    if (isPrivate) {
      const session = getSessionFromRequest(req);
      if (!session) {
        return NextResponse.json(
          { success: false, error: "Authentication required to access private files." },
          { status: 401 }
        );
      }
      if (!canAccessPrivateKey(key, session)) {
        return NextResponse.json(
          { success: false, error: "Forbidden: you do not have access to this private file." },
          { status: 403 }
        );
      }
    }

    const cfg = getR2Config();
    if (!cfg.configured) {
      return NextResponse.json(
        { success: false, error: "Cloudflare R2 is not configured on this server." },
        { status: 500 }
      );
    }

    const obj = await getFromR2(key);
    const fileName = path.basename(key) || "document";
    const ext = path.extname(fileName).toLowerCase();
    const contentType =
      obj.contentType && obj.contentType !== "application/octet-stream"
        ? obj.contentType
        : MIME_BY_EXT[ext] || "application/octet-stream";

    return new NextResponse(Buffer.from(obj.body), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `${forceDownload ? "attachment" : "inline"}; filename="${fileName.replace(/"/g, "")}"`,
        "Cache-Control": isPrivate ? "private, max-age=300" : "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Could not load document from Cloudflare R2." },
      { status: 404 }
    );
  }
}
