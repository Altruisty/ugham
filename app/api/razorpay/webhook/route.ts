import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { pgPool as pool } from "@/lib/pgPool";
import { safeCompare } from "@/lib/password";

export const dynamic = "force-dynamic";

/**
 * Razorpay Webhook Endpoint
 * Configure in Razorpay Dashboard -> Webhooks:
 *   URL: https://<your-domain>/api/razorpay/webhook
 *   Secret: RAZORPAY_WEBHOOK_SECRET
 *   Events: payment.captured, order.paid, refund.processed
 */
export async function POST(req: NextRequest) {
  const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || "").trim();
  if (!webhookSecret) {
    return NextResponse.json(
      { success: false, error: "RAZORPAY_WEBHOOK_SECRET is not configured on the server." },
      { status: 500 }
    );
  }

  const signature = (req.headers.get("x-razorpay-signature") || "").trim();
  if (!signature) {
    return NextResponse.json(
      { success: false, error: "Missing x-razorpay-signature header." },
      { status: 401 }
    );
  }

  const rawBody = await req.text();
  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  if (!safeCompare(expected, signature)) {
    return NextResponse.json(
      { success: false, error: "Invalid Razorpay webhook signature." },
      { status: 401 }
    );
  }

  let payload: any;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ success: false, error: "Invalid JSON payload." }, { status: 400 });
  }

  const eventType = String(payload?.event || "");
  const paymentEntity = payload?.payload?.payment?.entity;
  const refundEntity = payload?.payload?.refund?.entity;

  try {
    if (pool) {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS razorpay_webhook_events (
          event_id VARCHAR(120) PRIMARY KEY,
          event_type VARCHAR(80) NOT NULL,
          payment_id VARCHAR(120),
          order_id VARCHAR(120),
          amount_paise INTEGER,
          status VARCHAR(40),
          received_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
      `);

      const eventId =
        req.headers.get("x-razorpay-event-id") ||
        `${eventType}:${paymentEntity?.id || refundEntity?.id || Date.now()}`;

      // Idempotent insert — duplicate deliveries return 200 without double-processing
      const insertRes = await pool.query(
        `INSERT INTO razorpay_webhook_events (event_id, event_type, payment_id, order_id, amount_paise, status)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (event_id) DO NOTHING
         RETURNING event_id`,
        [
          eventId,
          eventType,
          paymentEntity?.id || refundEntity?.payment_id || null,
          paymentEntity?.order_id || null,
          Number(paymentEntity?.amount || refundEntity?.amount || 0) || null,
          paymentEntity?.status || refundEntity?.status || null,
        ]
      );

      if (insertRes.rowCount === 0) {
        return NextResponse.json({ success: true, duplicate: true });
      }

      if (eventType === "refund.processed" && refundEntity?.payment_id) {
        await pool.query(
          `UPDATE refund_requests
           SET status = 'completed',
               payment_method = COALESCE(NULLIF(payment_method, ''), 'Razorpay Refund'),
               reference_id = COALESCE(NULLIF(reference_id, ''), $2),
               completed_at = COALESCE(completed_at, CURRENT_TIMESTAMP)
           WHERE original_payment_id = $1`,
          [String(refundEntity.payment_id), String(refundEntity.id || "")]
        );
      }
    }

    return NextResponse.json({ success: true, event: eventType });
  } catch (err: any) {
    console.error("Razorpay webhook handling error:", err?.message || err);
    return NextResponse.json({ success: false, error: "Webhook processing failed." }, { status: 500 });
  }
}
