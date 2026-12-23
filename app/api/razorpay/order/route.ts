import { NextRequest, NextResponse } from "next/server";
import { getEventEditions } from "@/lib/editions";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { pgPool, isPgAvailable, markPgHealthy, markPgUnavailable } from "@/lib/pgPool";

export const dynamic = "force-dynamic";
export const maxDuration = 20;

export async function GET() {
  const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "";
  return NextResponse.json({
    success: true,
    configured: Boolean(keyId),
    isTestMode: keyId.startsWith("rzp_test_"),
  });
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit({ key: `rzp_order:${ip}`, limit: 20, windowMs: 60_000 });
    if (!rl.allowed) {
      return NextResponse.json(
        { success: false, error: `Too many payment requests. Please retry in ${rl.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { eventName, teamSize } = body;

    const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "";
    const keySecret = process.env.RAZORPAY_KEY_SECRET || "";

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
    const parsedSize = Math.max(1, Number(teamSize || 2));
    const totalInr = pricingMode === "per_member" ? parsedSize * feeAmount : feeAmount;
    const amountPaise = Math.round(totalInr * 100);

    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const receipt = `rcpt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    let orderId: string | undefined = undefined;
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
      if (rzpRes.ok) {
        const orderData = await rzpRes.json();
        orderId = orderData.id;
        // Persist pending order server-side for webhook verification & amount reconciliation
        if (orderId && pgPool && isPgAvailable()) {
          try {
            await pgPool.query(
              `INSERT INTO pending_registrations (order_id, amount_paise, currency, payload, status)
               VALUES ($1, $2, 'INR', $3::jsonb, 'pending')
               ON CONFLICT (order_id) DO NOTHING`,
              [
                orderId,
                amountPaise,
                JSON.stringify({ eventName: String(eventName || ""), teamSize: parsedSize, receipt }),
              ]
            );
            markPgHealthy();
          } catch (dbErr: any) {
            markPgUnavailable(dbErr);
          }
        }
      } else {
        const errData = await rzpRes.json().catch(() => ({}));
        console.error("Razorpay order creation failed:", errData);
      }
    } catch (orderErr) {
      console.error("Razorpay order API network error:", orderErr);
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
