import { NextResponse } from "next/server";
import { pgPool, isPgAvailable, markPgHealthy, markPgUnavailable } from "@/lib/pgPool";
import { getRegistrations } from "@/lib/db";

export const dynamic = "force-dynamic";
export const maxDuration = 15;

interface CachedCounts {
  payload: {
    success: true;
    totalTeams: number;
    totalParticipants: number;
    byEvent: Record<string, { teams: number; participants: number; womensTeams: number }>;
    updatedAt: string;
    source: "sql_aggregate" | "local_fallback";
  };
  expiresAt: number;
}

const g = globalThis as typeof globalThis & { __ughamCountsCache?: CachedCounts };
const CACHE_TTL_MS = 20_000;

export async function GET() {
  try {
    const now = Date.now();
    if (g.__ughamCountsCache && g.__ughamCountsCache.expiresAt > now) {
      return NextResponse.json(g.__ughamCountsCache.payload, {
        headers: {
          "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30",
          "X-Counts-Cache": "HIT",
        },
      });
    }

    if (pgPool && isPgAvailable()) {
      try {
        const res = await pgPool.query(
          `SELECT
             lower(COALESCE(event_name, 'unknown')) AS slug,
             COUNT(*)::int AS teams,
             COALESCE(SUM(COALESCE(team_size, 1)), 0)::int AS participants,
             COUNT(*) FILTER (WHERE team_category = 'Women''s Only Team')::int AS womens_teams
           FROM event_registrations
           WHERE COALESCE(is_past_event, false) = false
             AND COALESCE(refund_status, '') <> 'refunded'
           GROUP BY lower(COALESCE(event_name, 'unknown'))`
        );
        markPgHealthy();

        const byEvent: Record<string, { teams: number; participants: number; womensTeams: number }> = {};
        let totalTeams = 0;
        let totalParticipants = 0;
        for (const row of res.rows) {
          byEvent[row.slug] = {
            teams: Number(row.teams || 0),
            participants: Number(row.participants || 0),
            womensTeams: Number(row.womens_teams || 0),
          };
          totalTeams += Number(row.teams || 0);
          totalParticipants += Number(row.participants || 0);
        }

        const payload = {
          success: true as const,
          totalTeams,
          totalParticipants,
          byEvent,
          updatedAt: new Date().toISOString(),
          source: "sql_aggregate" as const,
        };
        g.__ughamCountsCache = { payload, expiresAt: now + CACHE_TTL_MS };
        return NextResponse.json(payload, {
          headers: {
            "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30",
            "X-Counts-Cache": "MISS",
          },
        });
      } catch (err: any) {
        markPgUnavailable(err);
      }
    }

    // Fast local JSON fallback
    const all = await getRegistrations();
    const byEvent: Record<string, { teams: number; participants: number; womensTeams: number }> = {};
    let totalTeams = 0;
    let totalParticipants = 0;
    for (const r of all) {
      if (r.is_past_event || r.refund_status === "refunded") continue;
      const slug = (r.event_name || "unknown").toLowerCase();
      if (!byEvent[slug]) byEvent[slug] = { teams: 0, participants: 0, womensTeams: 0 };
      const size = Number(r.team_size) || (Array.isArray(r.members) ? r.members.length : 1);
      byEvent[slug].teams += 1;
      byEvent[slug].participants += size;
      if (r.team_category === "Women's Only Team") byEvent[slug].womensTeams += 1;
      totalTeams += 1;
      totalParticipants += size;
    }

    const payload = {
      success: true as const,
      totalTeams,
      totalParticipants,
      byEvent,
      updatedAt: new Date().toISOString(),
      source: "local_fallback" as const,
    };
    g.__ughamCountsCache = { payload, expiresAt: now + CACHE_TTL_MS };
    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30",
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
