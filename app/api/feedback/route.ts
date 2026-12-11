import { NextRequest, NextResponse } from "next/server";
import { getStudentFeedback, createStudentFeedback } from "@/lib/feedback";

export const dynamic = "force-dynamic";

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
    const body = await req.json();
    const { userName, userEmail, collegeName, eventSlug, eventName, rating, category, comment } = body;

    if (!userEmail || !eventSlug?.trim() || !comment?.trim()) {
      return NextResponse.json(
        { success: false, error: "Event, user email, and feedback comment are required." },
        { status: 400 }
      );
    }

    const entry = await createStudentFeedback({
      userName: userName || userEmail.split("@")[0] || "Participant",
      userEmail,
      collegeName,
      eventSlug,
      eventName: eventName || eventSlug,
      rating: Number(rating) || 5,
      category,
      comment,
    });

    return NextResponse.json({ success: true, entry }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
