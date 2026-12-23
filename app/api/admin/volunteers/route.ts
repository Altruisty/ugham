import { NextResponse } from "next/server";
import {
  deleteVolunteerCredential,
  getVolunteerCredentials,
  toggleVolunteerStatus,
  upsertVolunteerCredential,
  VolunteerCredentialRecord,
} from "@/lib/volunteers";
import { requireRole } from "@/lib/session";

export const dynamic = "force-dynamic";

function maskVolunteers(list: VolunteerCredentialRecord[]) {
  return list.map((v) => ({ ...v, password: "••••••••", hasPassword: Boolean(v.password) }));
}

export async function GET(req: Request) {
  const auth = requireRole(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const volunteers = await getVolunteerCredentials();
    return NextResponse.json({ success: true, volunteers: maskVolunteers(volunteers) });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = requireRole(req, ["admin"]);
  if (auth.error) return auth.error;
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
    return NextResponse.json({ success: true, volunteers: maskVolunteers(volunteers) });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const auth = requireRole(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const { id, status } = await req.json();
    if (!id || (status !== "active" && status !== "disabled")) {
      return NextResponse.json({ success: false, error: "Valid id and status required." }, { status: 400 });
    }
    const volunteers = await toggleVolunteerStatus(id, status);
    return NextResponse.json({ success: true, volunteers: maskVolunteers(volunteers) });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const auth = requireRole(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "Volunteer id required." }, { status: 400 });
    }
    const volunteers = await deleteVolunteerCredential(id);
    return NextResponse.json({ success: true, volunteers: maskVolunteers(volunteers) });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
