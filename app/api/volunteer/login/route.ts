import { NextResponse } from "next/server";
import { authenticateVolunteer } from "@/lib/volunteers";
import { setSessionCookie } from "@/lib/session";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const { username, password } = await req.json();
    if (!username || !password) {
      return NextResponse.json({ success: false, error: "Username and password are required." }, { status: 400 });
    }

    const rl = checkRateLimit({
      key: `volunteer-login:${ip}:${String(username).trim().toLowerCase()}`,
      limit: 12,
      windowMs: 15 * 60 * 1000,
    });
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

    const volunteer = await authenticateVolunteer(username, password);
    if (!volunteer) {
      return NextResponse.json(
        { success: false, error: "Invalid volunteer credentials or account disabled." },
        { status: 401 }
      );
    }
    const res = NextResponse.json({
      success: true,
      volunteer: {
        id: volunteer.id,
        eventSlug: volunteer.eventSlug,
        name: volunteer.name,
        email: volunteer.email,
        username: volunteer.username,
        roleLabel: volunteer.roleLabel,
      },
    });
    setSessionCookie(
      res,
      { role: "volunteer", sub: volunteer.username, name: volunteer.name, eventSlug: volunteer.eventSlug },
      60 * 60 * 24
    );
    return res;
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
