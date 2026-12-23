import { NextRequest, NextResponse } from "next/server";
import {
  getJuryCredentials,
  upsertJuryCredential,
  updateJuryStatus,
  deleteJuryCredential,
} from "@/lib/juries";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const eventSlug = (req.nextUrl.searchParams.get("eventSlug") || "").trim().toLowerCase();
    const all = await getJuryCredentials();
    const juries = eventSlug
      ? all.filter((j) => j.eventSlug.toLowerCase() === eventSlug)
      : all;
    return NextResponse.json({ success: true, juries });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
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
    return NextResponse.json({ success: true, juries });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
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
    return NextResponse.json({ success: true, juries });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = (req.nextUrl.searchParams.get("id") || "").trim();
    if (!id) {
      return NextResponse.json({ success: false, error: "id query param is required." }, { status: 400 });
    }
    const juries = await deleteJuryCredential(id);
    return NextResponse.json({ success: true, juries });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
