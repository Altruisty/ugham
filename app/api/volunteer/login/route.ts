import { NextResponse } from "next/server";
import { authenticateVolunteer } from "@/lib/volunteers";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const { username, password } = await req.json();
    if (!username || !password) {
      return NextResponse.json({ success: false, error: "Username and password are required." }, { status: 400 });
    }
    const volunteer = await authenticateVolunteer(username, password);
    if (!volunteer) {
      return NextResponse.json(
        { success: false, error: "Invalid volunteer credentials or account disabled." },
        { status: 401 }
      );
    }
    return NextResponse.json({
      success: true,
      volunteer: {
        id: volunteer.id,
        eventSlug: volunteer.eventSlug,
        name: volunteer.name,
        email: volunteer.email,
        username: volunteer.username,
        roleLabel: volunteer.roleLabel,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
