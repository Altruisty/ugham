import { NextRequest, NextResponse } from "next/server";
import {
  getStudentFeedback,
  createStudentFeedback,
  updateFeedbackFollowUp,
  type FollowUpStatus,
} from "@/lib/feedback";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";
export const maxDuration = 20;

export async function GET(req: NextRequest) {
  try {
    const email = (req.nextUrl.searchParams.get("email") || "").trim().toLowerCase();
    const all = await getStudentFeedback();
    const feedback = email ? all.filter((f) => f.userEmail.toLowerCase() === email) : all;
    return NextResponse.json({ success: true, feedback });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit({ key: `feedback:${ip}`, limit: 12, windowMs: 60_000 });
    if (!rl.allowed) {
      return NextResponse.json(
        { success: false, error: `Too many feedback submissions. Please retry in ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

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

    if (!userEmail || (!eventSlug?.trim() && !eventName?.trim())) {
      return NextResponse.json(
        { success: false, error: "Student email and attended event/programme are required." },
        { status: 400 }
      );
    }

    const entry = await createStudentFeedback({
      userName: userName || userEmail.split("@")[0] || "Student",
      userEmail,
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
