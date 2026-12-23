import { NextRequest, NextResponse } from "next/server";
import { authenticateJury } from "@/lib/juries";
import { getRegistrations } from "@/lib/db";
import { setSessionCookie } from "@/lib/session";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const body = await req.json();
    const username = String(body?.username || "").trim().toLowerCase();
    const password = String(body?.password || "").trim();

    if (!username || !password) {
      return NextResponse.json(
        { success: false, error: "Username and password are required." },
        { status: 400 }
      );
    }

    const rl = checkRateLimit({
      key: `jury-login:${ip}:${username}`,
      limit: 12,
      windowMs: 15 * 60 * 1000,
    });
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

    const { jury: match, disabled } = await authenticateJury(username, password);

    if (!match) {
      return NextResponse.json(
        { success: false, error: "Invalid jury username or password." },
        { status: 401 }
      );
    }

    if (disabled) {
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

    const res = NextResponse.json({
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
    setSessionCookie(
      res,
      { role: "jury", sub: match.username, name: match.name, eventSlug: match.eventSlug },
      60 * 60 * 24
    );
    return res;
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
