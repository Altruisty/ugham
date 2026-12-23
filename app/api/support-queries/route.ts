import { NextRequest, NextResponse } from "next/server";
import { getSupportQueries, createSupportQuery, updateSupportQueryStatus } from "@/lib/support";
import { requireRole, requireSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = requireSession(req);
  if (auth.error) return auth.error;
  try {
    const requestedEmail = (req.nextUrl.searchParams.get("email") || "").trim().toLowerCase();
    const allQueries = await getSupportQueries();
    if (auth.session.role === "admin") {
      const queries = requestedEmail
        ? allQueries.filter((q) => q.userEmail.toLowerCase() === requestedEmail)
        : allQueries;
      return NextResponse.json({ success: true, queries });
    }
    const queries = allQueries.filter((q) => q.userEmail.toLowerCase() === auth.session.sub);
    return NextResponse.json({ success: true, queries });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = requireSession(req);
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    const { userName, userEmail, collegeName, eventSlug, eventName, category, title, message } = body;
    const resolvedEmail = auth.session.role === "admin" ? String(userEmail || "").trim().toLowerCase() : auth.session.sub;

    if (!resolvedEmail || !title?.trim() || !message?.trim() || !eventSlug?.trim()) {
      return NextResponse.json(
        { success: false, error: "Event selection, title, query details, and user email are required." },
        { status: 400 }
      );
    }

    const query = await createSupportQuery({
      userName: userName || auth.session.name || resolvedEmail.split("@")[0] || "Participant",
      userEmail: resolvedEmail,
      collegeName,
      eventSlug: eventSlug.trim(),
      eventName: (eventName || eventSlug).trim(),
      category,
      title,
      message,
    });

    return NextResponse.json({ success: true, query }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = requireRole(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    const { id, status } = body;

    if (!id || (status !== "open" && status !== "solved")) {
      return NextResponse.json(
        { success: false, error: "Valid ticket ID and status ('open' or 'solved') are required." },
        { status: 400 }
      );
    }

    const queries = await updateSupportQueryStatus(id, status);
    return NextResponse.json({ success: true, queries });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
