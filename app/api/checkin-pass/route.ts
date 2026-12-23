import { NextResponse } from "next/server";
import { getEventDisplayName, getRegistrations } from "@/lib/db";
import { requireSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = requireSession(req);
  if (auth.error) return auth.error;
  try {
    const { searchParams } = new URL(req.url);
    const teamId = (searchParams.get("teamId") || "").trim().toLowerCase();
    const checkinId = (searchParams.get("checkinId") || "").trim().toLowerCase();

    if (!teamId && !checkinId) {
      return NextResponse.json({ success: false, error: "teamId or checkinId required" }, { status: 400 });
    }

    const all = await getRegistrations();
    const found = all.find(
      (r) =>
        (teamId && r.id.toLowerCase() === teamId) ||
        (checkinId && (r.checkin_id || "").toLowerCase() === checkinId)
    );

    if (!found) {
      return NextResponse.json({ success: false, error: "Team pass not found." }, { status: 404 });
    }

    const isStaff =
      auth.session.role === "admin" ||
      auth.session.role === "volunteer" ||
      auth.session.role === "jury";
    const isTeamMember =
      (found.leader_email || "").toLowerCase() === auth.session.sub ||
      (found.members || []).some((m) => (m.email || "").toLowerCase() === auth.session.sub);

    if (!isStaff && !isTeamMember) {
      return NextResponse.json(
        { success: false, error: "Forbidden: you can only view your own check-in pass." },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      pass: {
        teamId: found.id,
        checkinId: found.checkin_id,
        teamName: found.team_name,
        eventName: getEventDisplayName(found.event_name),
        collegeName: found.college_name,
        domain: found.domain,
        attendanceCheckedIn: Boolean(found.attendance_checked_in),
        slotTime: found.presentation_schedule?.slotTime || "",
        juryName: found.presentation_schedule?.juryName || "",
        roomName: found.presentation_schedule?.roomName || "",
        tableNumber: found.presentation_schedule?.tableNumber || "",
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
