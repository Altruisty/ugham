import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const category = String(formData.get("category") || "documents").replace(/[^a-zA-Z0-9_-]/g, "");
    const eventScope = String(formData.get("eventScope") || "general").replace(/[^a-zA-Z0-9_-]/g, "");

    if (!file) {
      return NextResponse.json({ success: false, error: "No file provided." }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    if (buffer.length > 25 * 1024 * 1024) {
      return NextResponse.json({ success: false, error: "File exceeds 25MB limit." }, { status: 400 });
    }

    const safeExt = path.extname(file.name || "").replace(/[^a-zA-Z0-9.]/g, "") || ".bin";
    const safeBase = path
      .basename(file.name || "asset", path.extname(file.name || ""))
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 40);

    const relDir = path.join("uploads", eventScope, category);
    const absDir = path.join(process.cwd(), "public", relDir);
    fs.mkdirSync(absDir, { recursive: true });

    const filename = `${safeBase}_${Date.now()}${safeExt}`;
    const absPath = path.join(absDir, filename);
    fs.writeFileSync(absPath, buffer);

    const publicUrl = `/${relDir.replace(/\\/g, "/")}/${filename}`;
    return NextResponse.json({
      success: true,
      url: publicUrl,
      fileName: file.name,
      size: buffer.length,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || "Upload failed." }, { status: 500 });
  }
}
