import { NextRequest, NextResponse } from "next/server";
import { getEventEditions } from "@/lib/editions";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function GET() {
  const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "";
  return NextResponse.json({
    success: true,
    configured: Boolean(keyId),
    isTestMode: keyId.startsWith("rzp_test_"),
  });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit({ key: `rzp-order:${ip}`, limit: 15, windowMs: 15 * 60 * 1000 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  try {
    const body = await req.json();
    const { eventName, teamSize } = body;

    const keyId = (process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "").trim();
    const keySecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();

    if (!keyId || !keySecret) {
      return NextResponse.json(
        { success: false, error: "Razorpay keys are not configured on the server." },
        { status: 500 }
      );
    }

    const editions = await getEventEditions();
    const matched = editions.find((e) => e.slug === eventName);
    if (matched && (matched.status !== "active" || matched.registrationClosed)) {
      return NextResponse.json(
        { success: false, error: `Registrations for ${matched.title} are currently stopped.` },
        { status: 403 }
      );
    }
    const isShePitch =
      matched?.series === "shepitch_chennai" ||
      matched?.series === "shepitch_coimbatore" ||
      String(eventName || "").includes("shepitch");

    const pricingMode = matched?.pricingMode ?? (isShePitch ? "per_member" : "flat_team");
    const feeAmount = matched?.feeAmount ?? (isShePitch ? 99 : 299);
    const minSize = matched?.teamSizeMin ?? (isShePitch ? 3 : 2);
    const maxSize = matched?.teamSizeMax ?? (isShePitch ? 4 : 3);
    const parsedSize = Number(teamSize);
    if (!Number.isInteger(parsedSize) || parsedSize < minSize || parsedSize > maxSize) {
      return NextResponse.json(
        { success: false, error: `Team size must be between ${minSize} and ${maxSize} members.` },
        { status: 400 }
      );
    }

    const totalInr = pricingMode === "per_member" ? parsedSize * feeAmount : feeAmount;
    const amountPaise = Math.round(totalInr * 100);

    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const receipt = `rcpt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    let orderId: string | undefined;
    try {
      const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${authHeader}`,
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: "INR",
          receipt,
          notes: {
            event: String(eventName || ""),
            teamSize: String(parsedSize),
          },
        }),
      });
      if (!rzpRes.ok) {
        const errData = await rzpRes.json().catch(() => ({}));
        console.error("Razorpay order creation failed:", errData);
        return NextResponse.json(
          {
            success: false,
            error: errData?.error?.description || "Unable to create Razorpay payment order.",
          },
          { status: 502 }
        );
      }
      const orderData = await rzpRes.json();
      orderId = orderData.id;
    } catch (orderErr) {
      console.error("Razorpay order API network error:", orderErr);
      return NextResponse.json(
        { success: false, error: "Payment gateway unreachable. Please try again shortly." },
        { status: 502 }
      );
    }

    if (!orderId) {
      return NextResponse.json(
        { success: false, error: "Payment gateway did not return a valid order ID." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      keyId,
      orderId,
      amount: amountPaise,
      amountInr: totalInr,
      currency: "INR",
      isTestMode: keyId.startsWith("rzp_test_"),
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to initialize payment order" },
      { status: 500 }
    );
  }
}
