import { NextRequest, NextResponse } from "next/server";
import { getRegistrations } from "@/lib/db";
import { requireSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = requireSession(req);
  if (auth.error) return auth.error;
  try {
    const { searchParams } = new URL(req.url);
    const email = (searchParams.get("email") || auth.session.sub || "").trim().toLowerCase();

    if (!email) {
      return NextResponse.json({ success: false, error: "Email query parameter is required" }, { status: 400 });
    }

    if (auth.session.role !== "admin" && auth.session.sub !== email) {
      return NextResponse.json(
        { success: false, error: "Forbidden: you can only view your own registrations." },
        { status: 403 }
      );
    }

    const allRegistrations = await getRegistrations();
    const userRegistrations = allRegistrations.filter((reg: any) => {
      const isLeader = reg.leader_email?.toLowerCase() === email;
      const isMember = Array.isArray(reg.members) && reg.members.some(
        (m: any) => m.email?.toLowerCase() === email
      );
      return isLeader || isMember;
    });

    return NextResponse.json({
      success: true,
      email,
      registrations: userRegistrations,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
