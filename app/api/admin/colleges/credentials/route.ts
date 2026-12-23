import { NextResponse } from "next/server";
import { getCollegeCredentials, saveCollegeCredential, deleteCollegeCredential, CollegeCredential } from "@/lib/colleges";
import { requireRole } from "@/lib/session";

export const dynamic = "force-dynamic";

function maskCreds(list: CollegeCredential[]) {
  return list.map((c) => ({ ...c, password: "••••••••", hasPassword: Boolean(c.password) }));
}

export async function GET(req: Request) {
  const auth = requireRole(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const credentials = await getCollegeCredentials();
    return NextResponse.json({ success: true, credentials: maskCreds(credentials) });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = requireRole(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const body: CollegeCredential = await req.json();
    if (!body.collegeName || !body.username || !body.password) {
      return NextResponse.json(
        { success: false, error: "collegeName, username, and password are required" },
        { status: 400 }
      );
    }
    const updated = await saveCollegeCredential({
      collegeName: body.collegeName.trim(),
      username: body.username.trim(),
      password: body.password.trim(),
      contactEmail: body.contactEmail ? body.contactEmail.trim() : undefined,
    });
    return NextResponse.json({ success: true, credentials: maskCreds(updated) });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const auth = requireRole(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const { searchParams } = new URL(req.url);
    const collegeName = searchParams.get("collegeName") || "";
    if (!collegeName.trim()) {
      return NextResponse.json({ success: false, error: "collegeName is required" }, { status: 400 });
    }
    const updated = await deleteCollegeCredential(collegeName);
    return NextResponse.json({ success: true, credentials: maskCreds(updated) });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
