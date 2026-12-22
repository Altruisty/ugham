import { NextResponse } from "next/server";
import {
  deleteVolunteerCredential,
  getVolunteerCredentials,
  toggleVolunteerStatus,
  upsertVolunteerCredential,
} from "@/lib/volunteers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const volunteers = await getVolunteerCredentials();
    return NextResponse.json({ success: true, volunteers });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { id, eventSlug, name, email, username, password, roleLabel, status } = body;
    if (!eventSlug || !name || !username || !password) {
      return NextResponse.json(
        { success: false, error: "Event, name, username, and password are required." },
        { status: 400 }
      );
    }
    const volunteers = await upsertVolunteerCredential({
      id,
      eventSlug,
      name,
      email,
      username,
      password,
      roleLabel,
      status,
    });
    return NextResponse.json({ success: true, volunteers });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const { id, status } = await req.json();
    if (!id || (status !== "active" && status !== "disabled")) {
      return NextResponse.json({ success: false, error: "Valid id and status required." }, { status: 400 });
    }
    const volunteers = await toggleVolunteerStatus(id, status);
    return NextResponse.json({ success: true, volunteers });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "Volunteer id required." }, { status: 400 });
    }
    const volunteers = await deleteVolunteerCredential(id);
    return NextResponse.json({ success: true, volunteers });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
