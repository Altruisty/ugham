import { NextRequest, NextResponse } from "next/server";
import { safeCompare } from "@/lib/password";
import { setSessionCookie } from "@/lib/session";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit({ key: `admin-login:${ip}`, limit: 10, windowMs: 15 * 60 * 1000 });
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

    const body = await req.json().catch(() => ({}));
    const submitted = typeof body.password === "string" ? body.password.trim() : "";

    if (!submitted) {
      return NextResponse.json(
        { success: false, error: "Please enter the executive admin access key." },
        { status: 400 }
      );
    }

    const candidates = [
      process.env.ADMIN_PASSWORD,
      ...(process.env.ADMIN_ACCESS_KEYS ? process.env.ADMIN_ACCESS_KEYS.split(",") : []),
    ]
      .map((val) => (val || "").trim())
      .filter(Boolean);

    if (candidates.length === 0) {
      return NextResponse.json(
        { success: false, error: "ADMIN_PASSWORD is not configured on the server." },
        { status: 500 }
      );
    }

    const isMatch = candidates.some((key) => safeCompare(submitted, key));
    if (!isMatch) {
      return NextResponse.json(
        { success: false, error: "Invalid admin access key." },
        { status: 401 }
      );
    }

    const res = NextResponse.json({ success: true });
    setSessionCookie(res, { role: "admin", sub: "admin", name: "UGHAM Admin" }, 60 * 60 * 12);
    return res;
  } catch {
    return NextResponse.json(
      { success: false, error: "Authentication check failed." },
      { status: 500 }
    );
  }
}
