import { NextResponse } from "next/server";
import { getEventDisplayName, getRegistrations, updateTeamStatus } from "@/lib/db";
import { requireRole } from "@/lib/session";

export const dynamic = "force-dynamic";

function eventMatchesScope(eventName: string, scope: string): boolean {
  const ev = (eventName || "").toLowerCase();
  const target = (scope || "").toLowerCase();
  if (!target) return true;
  if (target === "shepitch_chennai") {
    return ev === "shepitch_chennai" || ev === "shepitch" || ev.startsWith("shepitch_chennai_edition_");
  }
  if (target === "shepitch_coimbatore") {
    return ev === "shepitch_coimbatore" || ev.startsWith("shepitch_coimbatore_edition_");
  }
  if (target === "hackpick") {
    return ev === "hackpick" || ev.startsWith("hackpick_edition_");
  }
  return ev === target;
}

function extractTeamQuery(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("UGHAM_CHECKIN:")) {
    return trimmed.replace("UGHAM_CHECKIN:", "").trim();
  }
  try {
    if (trimmed.startsWith("http")) {
      const u = new URL(trimmed);
      return u.searchParams.get("scan") || u.searchParams.get("teamId") || u.searchParams.get("checkinId") || trimmed;
    }
  } catch {}
  return trimmed;
}

export async function GET(req: Request) {
  const auth = requireRole(req, ["volunteer", "admin"]);
  if (auth.error) return auth.error;
  try {
    const { searchParams } = new URL(req.url);
    const rawCode = searchParams.get("code") || searchParams.get("scan") || "";
    const code = extractTeamQuery(rawCode).toLowerCase();
    if (!code) {
      return NextResponse.json({ success: false, error: "Scan ID or Team ID is required." }, { status: 400 });
    }

    const all = await getRegistrations();
    const team = all.find(
      (r) =>
        r.id.toLowerCase() === code ||
        (r.checkin_id || "").toLowerCase() === code ||
        (r.team_code || "").toLowerCase() === code
    );

    if (!team) {
      return NextResponse.json({ success: false, error: "No team matched that QR code / Check-In ID." }, { status: 404 });
    }

    if (auth.session.role === "volunteer" && !eventMatchesScope(team.event_name, auth.session.eventSlug || "")) {
      return NextResponse.json(
        { success: false, error: "Forbidden: this squad belongs to a different event." },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      team: {
        id: team.id,
        checkinId: team.checkin_id,
        teamCode: team.team_code,
        teamName: team.team_name,
        eventName: getEventDisplayName(team.event_name),
        eventSlug: team.event_name,
        collegeName: team.college_name,
        domain: team.domain,
        yearOfStudy: team.year_of_study,
        department: team.department,
        attendanceCheckedIn: Boolean(team.attendance_checked_in),
        presentMembers: team.present_members || [],
        members: Array.isArray(team.members) && team.members.length > 0
          ? team.members
          : [{ name: team.leader_name, email: team.leader_email, phone: team.mobile, role: "Leader" }],
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = requireRole(req, ["volunteer", "admin"]);
  if (auth.error) return auth.error;
  try {
    const { teamId, presentMembers } = await req.json();
    if (!teamId || !Array.isArray(presentMembers)) {
      return NextResponse.json({ success: false, error: "teamId and presentMembers array required." }, { status: 400 });
    }

    if (auth.session.role === "volunteer") {
      const all = await getRegistrations();
      const target = all.find((r) => r.id === teamId);
      if (!target || !eventMatchesScope(target.event_name, auth.session.eventSlug || "")) {
        return NextResponse.json(
          { success: false, error: "Forbidden: this squad belongs to a different event." },
          { status: 403 }
        );
      }
    }

    const checkedIn = presentMembers.length > 0;
    await updateTeamStatus(teamId, {
      present_members: presentMembers,
      attendance_checked_in: checkedIn,
      attendance_checked_in_at: checkedIn ? new Date().toISOString() : "",
    });

    return NextResponse.json({
      success: true,
      message: checkedIn
        ? `Recorded ${presentMembers.length} student(s) as entered! Synced live to Admin Attendance.`
        : "Attendance cleared for this squad.",
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
