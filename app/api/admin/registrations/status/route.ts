import { NextResponse } from "next/server";
import { updateTeamStatus, getRegistrations } from "@/lib/db";
import { requireRole } from "@/lib/session";

export const dynamic = "force-dynamic";

function eventMatchesScope(eventName: string, scope: string): boolean {
  const ev = (eventName || "").toLowerCase();
  const target = (scope || "").toLowerCase();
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

export async function POST(req: Request) {
  const auth = requireRole(req, ["admin", "jury"]);
  if (auth.error) return auth.error;
  try {
    const {
      id,
      round_status,
      internship_selected,
      internship_reason,
      jury_feedback,
      is_past_event,
      certificate_issued,
      certificate_title,
      certificate_issued_at,
      team_category,
      attendance_checked_in,
      attendance_checked_in_at,
      present_members,
      round_published,
      published_round_status,
      presentation_schedule,
    } = await req.json();
    if (!id) {
      return NextResponse.json({ success: false, error: "Registration ID required" }, { status: 400 });
    }

    if (auth.session.role === "jury") {
      const all = await getRegistrations();
      const target = all.find((r) => r.id === id);
      if (!target || !eventMatchesScope(target.event_name, auth.session.eventSlug || "")) {
        return NextResponse.json(
          { success: false, error: "Forbidden: team is outside your assigned event." },
          { status: 403 }
        );
      }
      // Juries may only update evaluation feedback & round recommendation
      await updateTeamStatus(id, {
        round_status,
        internship_selected,
        internship_reason,
        jury_feedback,
      });
      return NextResponse.json({ success: true, message: "Jury evaluation updated successfully" });
    }

    await updateTeamStatus(id, {
      round_status,
      internship_selected,
      internship_reason,
      jury_feedback,
      is_past_event,
      certificate_issued,
      certificate_title,
      certificate_issued_at,
      team_category,
      attendance_checked_in,
      attendance_checked_in_at,
      present_members,
      round_published,
      published_round_status,
      presentation_schedule,
    });

    return NextResponse.json({ success: true, message: "Team status updated successfully" });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
