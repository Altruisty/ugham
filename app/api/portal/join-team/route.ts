import { NextResponse } from "next/server";
import { joinTeamByCode } from "@/lib/db";
import { requireSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const auth = requireSession(req);
  if (auth.error) return auth.error;
  try {
    const { teamCode, name, email, phone } = await req.json();
    const resolvedEmail = auth.session.role === "admin" ? String(email || "") : auth.session.sub;
    if (!teamCode || !name || !resolvedEmail) {
      return NextResponse.json(
        { success: false, error: "Team code, member name, and email are required." },
        { status: 400 }
      );
    }

    const result = await joinTeamByCode(String(teamCode), {
      name: String(name),
      email: resolvedEmail,
      phone: phone ? String(phone) : undefined,
    });

    if (!result.ok) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, registration: result.registration });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
