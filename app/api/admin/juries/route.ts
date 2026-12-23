import { NextRequest, NextResponse } from "next/server";
import {
  getJuryCredentials,
  upsertJuryCredential,
  updateJuryStatus,
  deleteJuryCredential,
  JuryCredentialRecord,
} from "@/lib/juries";
import { requireRole } from "@/lib/session";

export const dynamic = "force-dynamic";

function maskJuries(list: JuryCredentialRecord[]) {
  return list.map((j) => ({ ...j, password: "••••••••", hasPassword: Boolean(j.password) }));
}

export async function GET(req: NextRequest) {
  const auth = requireRole(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const eventSlug = (req.nextUrl.searchParams.get("eventSlug") || "").trim().toLowerCase();
    const all = await getJuryCredentials();
    const juries = eventSlug
      ? all.filter((j) => j.eventSlug.toLowerCase() === eventSlug)
      : all;
    return NextResponse.json({ success: true, juries: maskJuries(juries) });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = requireRole(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    const { id, eventSlug, name, email, username, password, specialization, status } = body;
    if (!eventSlug || !name?.trim() || !username?.trim() || !password?.trim()) {
      return NextResponse.json(
        { success: false, error: "eventSlug, name, username, and password are required." },
        { status: 400 }
      );
    }
    const juries = await upsertJuryCredential({
      id,
      eventSlug,
      name,
      email,
      username,
      password,
      specialization,
      status,
    });
    return NextResponse.json({ success: true, juries: maskJuries(juries) });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = requireRole(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    const { id, status } = body;
    if (!id || (status !== "active" && status !== "disabled")) {
      return NextResponse.json(
        { success: false, error: "Valid jury id and status ('active' | 'disabled') required." },
        { status: 400 }
      );
    }
    const juries = await updateJuryStatus(id, status);
    return NextResponse.json({ success: true, juries: maskJuries(juries) });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = requireRole(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const id = (req.nextUrl.searchParams.get("id") || "").trim();
    if (!id) {
      return NextResponse.json({ success: false, error: "id query param is required." }, { status: 400 });
    }
    const juries = await deleteJuryCredential(id);
    return NextResponse.json({ success: true, juries: maskJuries(juries) });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
