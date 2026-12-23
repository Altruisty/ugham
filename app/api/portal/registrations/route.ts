import { NextRequest, NextResponse } from "next/server";
import { getRegistrations } from "@/lib/db";
import { pgPool, isPgAvailable, markPgHealthy, markPgUnavailable } from "@/lib/pgPool";

export const dynamic = "force-dynamic";
export const maxDuration = 15;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const email = (searchParams.get("email") || "").trim().toLowerCase();

    if (!email || !email.includes("@")) {
      return NextResponse.json({ success: false, error: "Valid email query parameter is required" }, { status: 400 });
    }

    // Targeted parameterized SQL lookup (avoids full-table SELECT * transfer)
    if (pgPool && isPgAvailable()) {
      try {
        const res = await pgPool.query(
          `SELECT *
           FROM event_registrations
           WHERE lower(leader_email) = $1
              OR EXISTS (
                SELECT 1
                FROM jsonb_array_elements(COALESCE(members, '[]'::jsonb)) AS m
                WHERE lower(m->>'email') = $1
              )
           ORDER BY created_at DESC`,
          [email]
        );
        markPgHealthy();
        const userRegistrations = res.rows.map((r: any) => ({
          ...r,
          members: typeof r.members === "string" ? JSON.parse(r.members) : r.members || [],
          round_submissions:
            typeof r.round_submissions === "string"
              ? JSON.parse(r.round_submissions)
              : r.round_submissions || undefined,
          presentation_schedule:
            typeof r.presentation_schedule === "string"
              ? JSON.parse(r.presentation_schedule)
              : r.presentation_schedule || undefined,
          present_members:
            typeof r.present_members === "string"
              ? JSON.parse(r.present_members)
              : r.present_members || [],
          created_at: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
        }));
        return NextResponse.json({ success: true, email, registrations: userRegistrations });
      } catch (err: any) {
        markPgUnavailable(err);
      }
    }

    const allRegistrations = await getRegistrations();
    const userRegistrations = allRegistrations.filter((reg: any) => {
      const isLeader = reg.leader_email?.toLowerCase() === email;
      const isMember =
        Array.isArray(reg.members) &&
        reg.members.some((m: any) => m.email?.toLowerCase() === email);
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
