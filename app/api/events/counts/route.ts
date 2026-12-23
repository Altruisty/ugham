import { NextResponse } from "next/server";
import { pgPool as pool } from "@/lib/pgPool";
import { getRegistrations } from "@/lib/db";

export const dynamic = "force-dynamic";

const CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=20, stale-while-revalidate=30",
};

export async function GET() {
  try {
    const byEvent: Record<string, { teams: number; participants: number; womensTeams: number }> = {};
    let totalTeams = 0;
    let totalParticipants = 0;

    if (pool) {
      try {
        const res = await pool.query(`
          SELECT
            LOWER(COALESCE(event_name, 'unknown')) AS slug,
            COUNT(*)::int AS teams,
            COALESCE(SUM(COALESCE(team_size, 1)), 0)::int AS participants,
            COUNT(*) FILTER (WHERE team_category = 'Women''s Only Team')::int AS womens_teams
          FROM event_registrations
          WHERE COALESCE(is_past_event, false) = false
          GROUP BY LOWER(COALESCE(event_name, 'unknown'))
        `);
        for (const row of res.rows) {
          const teams = Number(row.teams || 0);
          const participants = Number(row.participants || 0);
          const womensTeams = Number(row.womens_teams || 0);
          byEvent[row.slug] = { teams, participants, womensTeams };
          totalTeams += teams;
          totalParticipants += participants;
        }
        return NextResponse.json(
          {
            success: true,
            totalTeams,
            totalParticipants,
            byEvent,
            updatedAt: new Date().toISOString(),
          },
          { headers: CACHE_HEADERS }
        );
      } catch (pgErr) {
        if (process.env.NODE_ENV === "production") {
          throw pgErr;
        }
      }
    }

    // Non-production local fallback only
    const all = await getRegistrations();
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

    return NextResponse.json(
      {
        success: true,
        totalTeams,
        totalParticipants,
        byEvent,
        updatedAt: new Date().toISOString(),
      },
      { headers: CACHE_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
