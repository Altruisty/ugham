import { NextRequest, NextResponse } from "next/server";
import { getStudentReviews, createStudentReview, computeReviewsSummary } from "@/lib/reviews";
import { getSessionFromRequest, requireSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = getSessionFromRequest(req);
    const isAdmin = session?.role === "admin";
    const email = (req.nextUrl.searchParams.get("email") || "").trim().toLowerCase();
    const all = await getStudentReviews();
    const summary = computeReviewsSummary(all);
    const filtered = email && isAdmin ? all.filter((r) => r.userEmail.toLowerCase() === email) : all;

    // Never expose student email/phone publicly; admins receive full contact fields
    const reviews = isAdmin
      ? filtered
      : filtered.map((r) => ({
          ...r,
          userEmail: "",
          phone: "",
        }));

    return NextResponse.json({ success: true, reviews, summary });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = requireSession(req);
  if (auth.error) return auth.error;
  try {
    const body = await req.json();
    const { userName, userEmail, phone, collegeName, eventSlug, eventName, rating, headline, comment } = body;
    const resolvedEmail = auth.session.role === "admin" ? String(userEmail || "").trim().toLowerCase() : auth.session.sub;

    if (!userName?.trim() || !resolvedEmail || !comment?.trim()) {
      return NextResponse.json(
        { success: false, error: "Name, email, and review comment are required." },
        { status: 400 }
      );
    }

    const review = await createStudentReview({
      userName,
      userEmail: resolvedEmail,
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
