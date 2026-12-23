import { NextResponse } from "next/server";
import { authenticateCollege } from "@/lib/colleges";
import { setSessionCookie } from "@/lib/session";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const { username, password } = await req.json();
    if (!username || !password) {
      return NextResponse.json(
        { success: false, error: "Please enter both College Username and Password" },
        { status: 400 }
      );
    }

    const rl = checkRateLimit({
      key: `college-login:${ip}:${String(username).trim().toLowerCase()}`,
      limit: 12,
      windowMs: 15 * 60 * 1000,
    });
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

    const matched = await authenticateCollege(username, password);
    if (!matched) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid college credentials. Please check your username and access password, or contact Ugham Administration.",
        },
        { status: 401 }
      );
    }

    const res = NextResponse.json({
      success: true,
      college: {
        collegeName: matched.collegeName,
        username: matched.username,
        contactEmail: matched.contactEmail,
      },
    });
    setSessionCookie(
      res,
      {
        role: "college",
        sub: matched.username,
        name: matched.collegeName,
        collegeName: matched.collegeName,
      },
      60 * 60 * 24 * 7
    );
    return res;
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
