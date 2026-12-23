import { NextRequest, NextResponse } from "next/server";
import { getRegistrations } from "@/lib/db";

export const dynamic = "force-dynamic";
export const maxDuration = 15;

const resultsCache = new Map<string, { data: any; expiresAt: number }>();
const RESULTS_TTL_MS = 20_000;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const eventFilter = (searchParams.get("event") || "").trim().toLowerCase();
    const cached = resultsCache.get(eventFilter);
    if (cached && cached.expiresAt > Date.now()) {
      return NextResponse.json(cached.data, {
        headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30" },
      });
    }

    const all = await getRegistrations();
    const filtered = all.filter((r) => {
      if (r.is_past_event) return false;
      if (!eventFilter) return true;
      return r.event_name.toLowerCase().includes(eventFilter);
    });

    const round1Selected: Array<{ teamId: string; teamName: string; college: string; domain: string; teamCategory?: string }> = [];
    const round2Selected: Array<{ teamId: string; teamName: string; college: string; domain: string; teamCategory?: string }> = [];
    const round3Selected: Array<{ teamId: string; teamName: string; college: string; domain: string; teamCategory?: string }> = [];

    for (const r of filtered) {
      const status = (r.round_status || "").toLowerCase();
      const entry = {
        teamId: r.id,
        teamName: r.team_name,
        college: r.college_name,
        domain: r.domain,
        teamCategory: r.team_category,
      };
      // Round 1 qualified if advanced to Round 2 or Round 3 / Finalist / Selected
      if (
        status.includes("round 2") ||
        status.includes("round 3") ||
        status.includes("finale") ||
        status.includes("present to juries") ||
        status.includes("winner") ||
        status.includes("selected")
      ) {
        if (!status.includes("round 1 - not selected")) {
          round1Selected.push(entry);
        }
      }
      // Round 2 qualified (Finalists) if in Round 3 / Finale / Winner
      if (
        status.includes("round 3") ||
        status.includes("finale") ||
        status.includes("present to juries") ||
        status.includes("winner")
      ) {
        round2Selected.push(entry);
      }
      // Round 3 winners / recognized teams
      if (status.includes("winner") || r.internship_selected) {
        round3Selected.push(entry);
      }
    }

    const payload = {
      success: true,
      rounds: {
        round1: round1Selected,
        round2: round2Selected,
        round3: round3Selected,
      },
    };
    resultsCache.set(eventFilter, { data: payload, expiresAt: Date.now() + RESULTS_TTL_MS });
    return NextResponse.json(payload, {
      headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30" },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
