import { NextRequest, NextResponse } from "next/server";
import {
  getStudentFeedback,
  createStudentFeedback,
  updateFeedbackFollowUp,
  type FollowUpStatus,
} from "@/lib/feedback";
import { requireRole, requireSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = requireSession(req);
  if (auth.error) return auth.error;
  try {
    const requestedEmail = (req.nextUrl.searchParams.get("email") || "").trim().toLowerCase();
    const all = await getStudentFeedback();
    if (auth.session.role === "admin") {
      const feedback = requestedEmail ? all.filter((f) => f.userEmail.toLowerCase() === requestedEmail) : all;
      return NextResponse.json({ success: true, feedback });
    }
    const feedback = all.filter((f) => f.userEmail.toLowerCase() === auth.session.sub);
    return NextResponse.json({ success: true, feedback });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = requireSession(req);
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    const {
      userName,
      userEmail,
      phone,
      collegeName,
      activityType,
      eventSlug,
      eventName,
      rating,
      category,
      comment,
      answers,
    } = body;

    const resolvedEmail = auth.session.role === "admin" ? String(userEmail || "").trim().toLowerCase() : auth.session.sub;

    if (!resolvedEmail || (!eventSlug?.trim() && !eventName?.trim())) {
      return NextResponse.json(
        { success: false, error: "Student email and attended event/programme are required." },
        { status: 400 }
      );
    }

    const entry = await createStudentFeedback({
      userName: userName || auth.session.name || resolvedEmail.split("@")[0] || "Student",
      userEmail: resolvedEmail,
      phone: phone || "",
      collegeName: collegeName || "",
      activityType: activityType || "Event",
      eventSlug: eventSlug || eventName || "general",
      eventName: eventName || eventSlug || "General Programme",
      rating: Number(rating) || 5,
      category,
      comment,
      answers,
    });

    return NextResponse.json({ success: true, entry }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = requireRole(req, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    const { id, followUpStatus, adminNotes } = body;
    if (!id || !followUpStatus) {
      return NextResponse.json(
        { success: false, error: "Feedback ID and follow-up status are required." },
        { status: 400 }
      );
    }
    const allowed: FollowUpStatus[] = ["Not Contacted", "Contacted", "Resolved"];
    if (!allowed.includes(followUpStatus)) {
      return NextResponse.json({ success: false, error: "Invalid follow-up status." }, { status: 400 });
    }
    const feedback = await updateFeedbackFollowUp(id, followUpStatus, adminNotes);
    return NextResponse.json({ success: true, feedback });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
