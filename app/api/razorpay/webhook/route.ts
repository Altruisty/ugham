import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { pgPool as pool } from "@/lib/pgPool";
import { safeCompare } from "@/lib/password";
import { getEventEditions } from "@/lib/editions";
import { getPendingRegistration } from "@/lib/pendingRegistrations";
import { finalizeVerifiedRegistration } from "@/lib/registrationFinalize";

export const dynamic = "force-dynamic";

/**
 * Razorpay Webhook Endpoint
 * Configure in Razorpay Dashboard -> Webhooks:
 *   URL: https://<your-domain>/api/razorpay/webhook
 *   Secret: RAZORPAY_WEBHOOK_SECRET
 *   Events: payment.captured, order.paid, refund.processed
 *
 * Guarantees that a captured payment ALWAYS creates the event_registrations
 * record even if the user closes their browser immediately after paying.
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
  const orderEntity = payload?.payload?.order?.entity;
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
        `${eventType}:${paymentEntity?.id || orderEntity?.id || refundEntity?.id || Date.now()}`;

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
          paymentEntity?.order_id || orderEntity?.id || null,
          Number(paymentEntity?.amount || orderEntity?.amount || refundEntity?.amount || 0) || null,
          paymentEntity?.status || orderEntity?.status || refundEntity?.status || null,
        ]
      );

      if (insertRes.rowCount === 0) {
        return NextResponse.json({ success: true, duplicate: true });
      }
    }

    // Browser-close safety: auto-finalize registration when payment succeeds!
    if (eventType === "payment.captured" || eventType === "order.paid") {
      const orderId = String(paymentEntity?.order_id || orderEntity?.id || "").trim();
      const paymentId = String(paymentEntity?.id || "").trim();
      const paidPaise = Number(paymentEntity?.amount || orderEntity?.amount_paid || 0);
      const currency = String(paymentEntity?.currency || orderEntity?.currency || "INR").toUpperCase();

      if (orderId && paymentId) {
        const pending = await getPendingRegistration(orderId);
        if (
          pending &&
          paidPaise === pending.amountPaise &&
          currency === pending.currency.toUpperCase()
        ) {
          const editions = await getEventEditions();
          const matchedEdition = editions.find((e) => e.slug === pending.draft.eventName) || null;
          const finalized = await finalizeVerifiedRegistration({
            draft: pending.draft,
            paymentId,
            orderId,
            amountPaid: Math.round(pending.amountPaise / 100),
            edition: matchedEdition,
          });
          return NextResponse.json({
            success: true,
            event: eventType,
            registrationId: finalized.registration.id,
            createdByWebhook: finalized.created,
          });
        }
      }
    }

    if (eventType === "refund.processed" && refundEntity?.payment_id && pool) {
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

    return NextResponse.json({ success: true, event: eventType });
  } catch (err: any) {
    console.error("Razorpay webhook handling error:", err?.message || err);
    return NextResponse.json({ success: false, error: "Webhook processing failed." }, { status: 500 });
  }
}
