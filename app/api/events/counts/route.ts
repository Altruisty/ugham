import { NextResponse } from "next/server";
import { getRegistrations } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const all = await getRegistrations();
    const byEvent: Record<string, { teams: number; participants: number; womensTeams: number }> = {};
    let totalTeams = 0;
    let totalParticipants = 0;

    for (const r of all) {
      if (r.is_past_event) continue;
      const slug = (r.event_name || "unknown").toLowerCase();
      if (!byEvent[slug]) {
        byEvent[slug] = { teams: 0, participants: 0, womensTeams: 0 };
      }
      const size = Number(r.team_size) || (Array.isArray(r.members) ? r.members.length : 1);
      byEvent[slug].teams += 1;
      byEvent[slug].participants += size;
      if (r.team_category === "Women's Only Team") {
        byEvent[slug].womensTeams += 1;
      }
      totalTeams += 1;
      totalParticipants += size;
    }

    return NextResponse.json({
      success: true,
      totalTeams,
      totalParticipants,
      byEvent,
      updatedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
