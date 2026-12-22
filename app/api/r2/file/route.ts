import { NextResponse } from "next/server";
import path from "path";
import { getFromR2, getR2Config } from "@/lib/r2";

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

export async function GET(req: Request) {
  try {
    const cfg = getR2Config();
    if (!cfg.configured) {
      return NextResponse.json(
        { success: false, error: "Cloudflare R2 is not configured on this server." },
        { status: 500 }
      );
    }

    const { searchParams } = new URL(req.url);
    const key = (searchParams.get("key") || "").trim().replace(/^\/+/, "");
    const forceDownload = searchParams.get("download") === "1";

    if (!key || key.includes("..")) {
      return NextResponse.json({ success: false, error: "Invalid object key." }, { status: 400 });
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
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Could not load document from Cloudflare R2." },
      { status: 404 }
    );
  }
}
