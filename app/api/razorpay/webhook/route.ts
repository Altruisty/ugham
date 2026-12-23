import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { pgPool, isPgAvailable, markPgHealthy, markPgUnavailable } from "@/lib/pgPool";

export const dynamic = "force-dynamic";
export const maxDuration = 20;

/**
 * Razorpay Webhook Handler (Raw Body HMAC-SHA256 Verified & Idempotent)
 *
 * Configure in Razorpay Dashboard -> Webhooks:
 *   URL: https://ugham.com/api/razorpay/webhook
 *   Secret: RAZORPAY_WEBHOOK_SECRET (set in .env.local & Vercel env vars)
 *   Events: payment.captured, order.paid, payment.failed, refund.processed
 */
export async function POST(req: NextRequest) {
  try {
    const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || "").trim();
    if (!webhookSecret) {
      return NextResponse.json(
        { ok: false, error: "RAZORPAY_WEBHOOK_SECRET is not configured on the server." },
        { status: 500 }
      );
    }

    const rawBody = await req.text();
    const signature = (req.headers.get("x-razorpay-signature") || "").trim();
    if (!signature) {
      return NextResponse.json(
        { ok: false, error: "Missing x-razorpay-signature header." },
        { status: 400 }
      );
    }

    const expected = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    const sigBuf = Buffer.from(signature, "utf8");
    const expBuf = Buffer.from(expected, "utf8");
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return NextResponse.json(
        { ok: false, error: "Invalid webhook signature." },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody || "{}");
    const eventType = String(payload?.event || "");
    const paymentEntity = payload?.payload?.payment?.entity;
    const orderEntity = payload?.payload?.order?.entity;
    const refundEntity = payload?.payload?.refund?.entity;

    const orderId = String(paymentEntity?.order_id || orderEntity?.id || "").trim();
    const paymentId = String(paymentEntity?.id || refundEntity?.payment_id || "").trim();
    const amountPaise = Number(paymentEntity?.amount || orderEntity?.amount || 0);

    if (pgPool && isPgAvailable()) {
      try {
        if ((eventType === "payment.captured" || eventType === "order.paid") && orderId) {
          // Verify captured amount matches server-recorded order amount when present
          const pendingRes = await pgPool.query(
            `SELECT order_id, amount_paise, status FROM pending_registrations WHERE order_id = $1 LIMIT 1`,
            [orderId]
          );
          if (pendingRes.rows.length > 0) {
            const expectedAmount = Number(pendingRes.rows[0].amount_paise || 0);
            if (expectedAmount > 0 && amountPaise > 0 && amountPaise !== expectedAmount) {
              console.warn(`[razorpay-webhook] Amount mismatch for order ${orderId}`);
              return NextResponse.json(
                { ok: false, error: "Payment amount mismatch." },
                { status: 400 }
              );
            }
            if (pendingRes.rows[0].status !== "completed") {
              await pgPool.query(
                `UPDATE pending_registrations
                 SET status = 'captured',
                     payment_id = COALESCE(NULLIF($2, ''), payment_id),
                     completed_at = COALESCE(completed_at, CURRENT_TIMESTAMP)
                 WHERE order_id = $1`,
                [orderId, paymentId]
              );
            }
          }
          markPgHealthy();
        } else if (eventType === "payment.failed" && orderId) {
          await pgPool.query(
            `UPDATE pending_registrations
             SET status = CASE WHEN status = 'completed' THEN status ELSE 'failed' END,
                 payment_id = COALESCE(NULLIF($2, ''), payment_id)
             WHERE order_id = $1`,
            [orderId, paymentId]
          );
          markPgHealthy();
        } else if (eventType === "refund.processed" && paymentId) {
          const refundRef = String(refundEntity?.id || "").trim();
          await pgPool.query(
            `UPDATE refund_requests
             SET status = 'completed',
                 reference_id = COALESCE(NULLIF($2, ''), reference_id),
                 processed_at = COALESCE(processed_at, CURRENT_TIMESTAMP)
             WHERE original_payment_id = $1 AND status <> 'completed'`,
            [paymentId, refundRef]
          );
          markPgHealthy();
        }
      } catch (err: any) {
        markPgUnavailable(err);
        return NextResponse.json(
          { ok: false, error: "Temporary database error while recording webhook event." },
          { status: 503 }
        );
      }
    }

    return NextResponse.json({
      ok: true,
      event: eventType,
      orderId: orderId || undefined,
      paymentId: paymentId || undefined,
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Webhook processing failed." },
      { status: 500 }
    );
  }
}
