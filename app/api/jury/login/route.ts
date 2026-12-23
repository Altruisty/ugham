import { NextRequest, NextResponse } from "next/server";
import { getJuryCredentials } from "@/lib/juries";
import { getRegistrations } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const username = String(body?.username || "").trim().toLowerCase();
    const password = String(body?.password || "").trim();

    if (!username || !password) {
      return NextResponse.json(
        { success: false, error: "Username and password are required." },
        { status: 400 }
      );
    }

    const juries = await getJuryCredentials();
    const match = juries.find(
      (j) => j.username.toLowerCase() === username && j.password === password
    );

    if (!match) {
      return NextResponse.json(
        { success: false, error: "Invalid jury username or password." },
        { status: 401 }
      );
    }

    if (match.status === "disabled") {
      return NextResponse.json(
        { success: false, error: "This jury credential is currently disabled by Ugham Admin." },
        { status: 403 }
      );
    }

    const allRegs = await getRegistrations();
    const evTarget = match.eventSlug.toLowerCase();
    const teams = allRegs.filter((r) => {
      if (r.id.startsWith("UGH-TEST-")) return false;
      const ev = (r.event_name || "").toLowerCase();
      if (evTarget === "shepitch_chennai") {
        return ev === "shepitch_chennai" || ev === "shepitch" || ev.startsWith("shepitch_chennai_edition_");
      }
      if (evTarget === "shepitch_coimbatore") {
        return ev === "shepitch_coimbatore" || ev.startsWith("shepitch_coimbatore_edition_");
      }
      if (evTarget === "hackpick") {
        return ev === "hackpick" || ev.startsWith("hackpick_edition_");
      }
      return ev === evTarget;
    });

    return NextResponse.json({
      success: true,
      jury: {
        id: match.id,
        name: match.name,
        email: match.email,
        username: match.username,
        eventSlug: match.eventSlug,
        specialization: match.specialization,
      },
      teams,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
