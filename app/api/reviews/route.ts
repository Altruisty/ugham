import { NextRequest, NextResponse } from "next/server";
import { getStudentReviews, createStudentReview, computeReviewsSummary } from "@/lib/reviews";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";
export const maxDuration = 20;

export async function GET(req: NextRequest) {
  try {
    const email = (req.nextUrl.searchParams.get("email") || "").trim().toLowerCase();
    const all = await getStudentReviews();
    const summary = computeReviewsSummary(all);
    const reviews = email ? all.filter((r) => r.userEmail.toLowerCase() === email) : all;
    return NextResponse.json({ success: true, reviews, summary });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit({ key: `reviews:${ip}`, limit: 10, windowMs: 60_000 });
    if (!rl.allowed) {
      return NextResponse.json(
        { success: false, error: `Too many review submissions. Please retry in ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { userName, userEmail, phone, collegeName, eventSlug, eventName, rating, headline, comment } = body;

    if (!userName?.trim() || !userEmail?.trim() || !comment?.trim()) {
      return NextResponse.json(
        { success: false, error: "Name, email, and review comment are required." },
        { status: 400 }
      );
    }

    const review = await createStudentReview({
      userName,
      userEmail,
      phone,
      collegeName,
      eventSlug,
      eventName,
      rating: Number(rating) || 5,
      headline,
      comment,
    });
    const all = await getStudentReviews();
    const summary = computeReviewsSummary(all);
    return NextResponse.json({ success: true, review, summary }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
